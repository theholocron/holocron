import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

const source = WORKFLOWS["deploy-testflight"]!;

function job(name: string): string {
	const start = source.indexOf("\n  " + name + ":\n");
	const body = source.slice(start + 1);
	return body.split(/\n(?= {2}[A-Za-z0-9_-]+:\n)/)[0]!;
}

function script(body: string, name: string): string {
	const step = body.slice(body.indexOf("- name: " + name));
	const run = step.slice(step.indexOf("run: |\n") + "run: |\n".length);
	const lines = run.split("\n");
	const end = lines.findIndex((entry) => entry !== "" && !entry.startsWith("          "));
	return (end === -1 ? lines : lines.slice(0, end)).map((line) => line.slice(10)).join("\n");
}

const sha = "a".repeat(40);

function shell(body: string, env: Record<string, string>) {
	const dir = mkdtempSync(join(tmpdir(), "native-testflight-"));
	try {
		writeFileSync(
			join(dir, "gh"),
			[
				"#!/bin/sh",
				'test "$#" = 4 && test "$1" = api && test "$2" = repos/example/repo/git/ref/heads/beta/internal && test "$3" = --jq && test "$4" = .object.sha || exit 1',
				'printf "%s\\n" "$BRANCH_SHA"',
			].join("\n")
		);
		writeFileSync(
			join(dir, "git"),
			[
				"#!/bin/sh",
				'test "$#" = 2 && test "$1" = rev-parse && test "$2" = HEAD || exit 1',
				'printf "%s\\n" "$CHECKOUT_SHA"',
			].join("\n")
		);
		writeFileSync(
			join(dir, "pnpm"),
			[
				"#!/bin/sh",
				'printf "%s\\n" "$@" > "$ARGS_FILE"',
				// The provider (rather than the workflow shell) checks fixture credential presence.
				'test -n "$HOLOCRON_APP_STORE_CONNECT_KEY_ID" && test -n "$HOLOCRON_APP_STORE_CONNECT_ISSUER_ID" && test -n "$HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY" || exit 1',
				'exit "$COMMAND_STATUS"',
			].join("\n")
		);
		for (const bin of ["gh", "git", "pnpm"]) chmodSync(join(dir, bin), 0o700);
		const shadow = join(dir, "shadow");
		mkdirSync(shadow);
		for (const bin of ["gh", "git"]) {
			writeFileSync(join(shadow, bin), "#!/bin/sh\nexit 1\n");
			chmodSync(join(shadow, bin), 0o700);
		}
		const args = join(dir, "args");
		const outputFile = join(dir, "outputs");
		writeFileSync(args, "");
		writeFileSync(outputFile, "");
		const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", body], {
			cwd: dir,
			env: {
				PATH: (env["SHADOW_COMMANDS"] === "true" ? shadow + ":" : "") + dir + ":" + (process.env["PATH"] ?? ""),
				ARGS_FILE: args,
				GITHUB_OUTPUT: outputFile,
				GH_BIN: join(dir, "gh"),
				GIT_BIN: join(dir, "git"),
				CHECKOUT_SHA: sha,
				COMMAND_STATUS: "0",
				GITHUB_EVENT_NAME: "push",
				GITHUB_REF: "refs/heads/beta/internal",
				GITHUB_REF_TYPE: "branch",
				GITHUB_REF_PROTECTED: "true",
				GITHUB_REPOSITORY: "example/repo",
				GITHUB_SHA: sha,
				BRANCH_SHA: sha,
				TRUSTED_REF: "beta/internal",
				IS_FORK: "false",
				...env,
			},
			encoding: "utf8",
		});
		return {
			code: result.status,
			output: result.stdout + result.stderr,
			args: readFileSync(args, "utf8"),
			outputs: readFileSync(outputFile, "utf8"),
		};
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

describe("protected TestFlight workflow", () => {
	it("runs preflight only after a credential-free guard, and starts macOS only after preflight", () => {
		expect(job("guard")).not.toMatch(/environment:|secrets\./);
		expect(job("preflight")).toContain("needs: guard");
		expect(job("preflight")).toContain("runs-on: ubuntu-24.04");
		expect(job("deliver")).toContain("needs: preflight");
		expect(job("deliver")).toContain('runs-on: "${{ inputs.runner }}"');
		for (const name of ["preflight", "deliver"]) {
			const content = job(name);
			expect(content).toContain('environment: "${{ inputs.environment }}"');
			expect(content).toContain("ref: ${{ github.sha }}");
			expect(content).toContain("persist-credentials: false");
			expect(content).toContain("contents: read");
			expect(content).toContain("pnpm install --frozen-lockfile --ignore-scripts");
			expect(content.indexOf("Locate runner GitHub tools")).toBeLessThan(content.indexOf("actions/checkout@"));
			expect(content).toContain("GH_BIN: ${{ steps.runner-tools.outputs.gh }}");
			expect(content).toContain("GIT_BIN: ${{ steps.runner-tools.outputs.git }}");
			expect(content.match(/BASH_ENV: \/dev\/null/g)).toHaveLength(3);
			expect(content).toContain("pnpm exec holocron probe generated check");
			expect(content.indexOf("pnpm exec holocron probe generated check")).toBeLessThan(
				content.indexOf("secrets.")
			);
			expect(content.match(/secrets\.HOLOCRON_APP_STORE_CONNECT_[A-Z_]+/g)).toHaveLength(3);
		}
		const actions = [...source.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1]);
		expect(actions).toHaveLength(6);
		expect(actions.every((action) => /@[a-f0-9]{40}$/.test(action!))).toBe(true);
		expect(source).not.toMatch(/upload-artifact|allow-dirty|set -x|--env production/);
		expect(job("guard")).toContain("BASH_ENV: /dev/null");
	});

	it("permits only a protected, non-fork push or manual run of the exact branch head", () => {
		const guard = script(job("guard"), "Check event and trusted branch head");
		expect(shell(guard, {}).code).toBe(0);
		expect(shell(guard, { GITHUB_EVENT_NAME: "workflow_dispatch" }).code).toBe(0);
		const rejected: Record<string, string>[] = [
			{ GITHUB_EVENT_NAME: "pull_request" },
			{ GITHUB_EVENT_NAME: "pull_request_target" },
			{ GITHUB_EVENT_NAME: "workflow_run" },
			{ IS_FORK: "true" },
			{ GITHUB_REF: "refs/heads/main" },
			{ GITHUB_REF_TYPE: "tag" },
			{ GITHUB_REF_PROTECTED: "false" },
			{ GITHUB_SHA: "not-a-sha" },
			{ BRANCH_SHA: "b".repeat(40) },
		];
		for (const env of rejected) {
			expect(shell(guard, env).code).toBe(1);
		}
	});

	it("captures trusted runner tool paths before checkout and rechecks the current revision using those paths", () => {
		for (const name of ["preflight", "deliver"]) {
			const locate = script(job(name), "Locate runner GitHub tools");
			const located = shell(locate, {});
			expect(located.code).toBe(0);
			expect(located.outputs).toMatch(/^gh=\/[^\n]+\/gh\ngit=\/[^\n]+\/git\n$/);
			const confirm = script(job(name), "Confirm current checkout and branch head");
			expect(confirm).toContain('"$GH_BIN" api');
			expect(confirm).toContain('"$GIT_BIN" rev-parse HEAD');
			expect(shell(confirm, {}).code).toBe(0);
			expect(shell(confirm, { SHADOW_COMMANDS: "true" }).code).toBe(0);
			expect(shell(confirm, { CHECKOUT_SHA: "b".repeat(40) }).code).toBe(1);
			expect(shell(confirm, { BRANCH_SHA: "b".repeat(40) }).code).toBe(1);
		}
	});

	it("invokes only the read-only probe then internal delivery with literal arguments; absent credentials and command errors fail", () => {
		const credentials = {
			HOLOCRON_APP_STORE_CONNECT_KEY_ID: "fixture-key",
			HOLOCRON_APP_STORE_CONNECT_ISSUER_ID: "fixture-issuer",
			HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY: "fixture-pem",
			BUNDLE_ID: "com.example.app",
			APP_PLATFORM: "ios",
			TESTFLIGHT_GROUP: "Core Team",
			DEVELOPER_TEAM_ID: "ABCD123456",
			APP_NAME: "ios",
		};
		const preflight = script(job("preflight"), "Read Apple app, group, build list and provisioning access");
		const delivery = script(job("deliver"), "Archive, validate, export and confirm internal TestFlight delivery");
		expect(shell(preflight, credentials).args.trim().split("\n")).toEqual([
			"exec",
			"holocron",
			"probe",
			"apple",
			"testflight-preflight",
			"com.example.app",
			"ios",
			"Core Team",
		]);
		expect(shell(delivery, credentials).args.trim().split("\n")).toEqual([
			"exec",
			"holocron",
			"deploy",
			"ios",
			"--env",
			"preview",
		]);
		for (const command of [preflight, delivery]) {
			expect(command).not.toContain("HOLOCRON_APP_STORE_CONNECT");
			expect(shell(command, { ...credentials, COMMAND_STATUS: "1" }).code).toBe(1);
			for (const key of Object.keys(credentials).filter((name) => name.startsWith("HOLOCRON_"))) {
				const result = shell(command, { ...credentials, [key]: "" });
				expect(result.code).not.toBe(0);
				expect(result.args).not.toBe("");
				expect(result.output).not.toMatch(/fixture-key|fixture-issuer|fixture-pem/);
			}
		}
	});
});
