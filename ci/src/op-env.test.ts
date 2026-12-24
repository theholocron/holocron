import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import opEnvAction from "../actions/op-env/action.yml";
import { ACTIONS } from "./index.js";

/** The action's `run:` block, dedented: the real script, not a copy of it. */
function script(): string {
	const m = /run: \|\n([\s\S]*)$/.exec(opEnvAction);
	if (!m) throw new Error("could not find the run block in op-env/action.yml");
	return m[1]!
		.split("\n")
		.map((l) => l.replace(/^ {8}/, ""))
		.join("\n");
}

/** Run the script with a fake `op` that prints `environment`, and capture what reaches $GITHUB_ENV. */
function run(environment: string, env: Record<string, string> = {}, opScript?: string) {
	const dir = mkdtempSync(join(tmpdir(), "op-env-"));
	const ghEnv = join(dir, "github-env");
	writeFileSync(ghEnv, "");
	const data = join(dir, "environment.txt");
	writeFileSync(data, environment);
	const argv = join(dir, "argv");
	writeFileSync(join(dir, "op"), opScript ?? `#!/bin/bash\nprintf '%s ' "$@" > "${argv}"\ncat "${data}"\n`);
	chmodSync(join(dir, "op"), 0o755);
	const r = spawnSync("bash", ["-c", script()], {
		env: {
			PATH: `${dir}:${process.env["PATH"]}`,
			GITHUB_ENV: ghEnv,
			ENVIRONMENT_ID: "env-123",
			MIN_MASK_LENGTH: "8",
			...env,
		},
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
	let seenArgv = "";
	try {
		seenArgv = readFileSync(argv, "utf8");
	} catch {
		// the fake op did not run to the point of recording its arguments
	}
	return {
		code: r.status,
		stdout: r.stdout,
		out: `${r.stdout}${r.stderr}`,
		githubEnv: readFileSync(ghEnv, "utf8"),
		argv: seenArgv,
	};
}

describe("op-env action", () => {
	it("is registered as a composite action", () => {
		expect(ACTIONS["op-env"]).toBe(opEnvAction);
		expect(opEnvAction).toContain("using: composite");
	});

	it("requires the token and the environment id, with no default for either", () => {
		expect(opEnvAction).toMatch(/service-account-token:\n\s+description:[\s\S]*?required: true/);
		expect(opEnvAction).toMatch(/environment-id:\n\s+description:[^\n]*\n\s+required: true\n\s+version:/);
	});

	it("pins the op CLI in one place, the `version` input, and points at the stable-release condition", () => {
		const code = opEnvAction.split("\n").filter((l) => !l.trim().startsWith("#"));
		expect(code.filter((l) => l.includes("2.35.0-beta.01"))).toHaveLength(1);
		expect(opEnvAction).toMatch(/version:\n[\s\S]*?default: 2\.35\.0-beta\.01/);
		expect(opEnvAction).toMatch(/Drop this pin[\s\S]*stable `op` release/);
		expect(opEnvAction).toContain("version: ${{ inputs.version }}");
	});

	it("pins the install action by SHA", () => {
		expect(opEnvAction).toMatch(/uses: 1password\/install-cli-action@[0-9a-f]{40} # v/);
	});

	it("passes inputs through env, never interpolated into the script", () => {
		expect(script()).not.toContain("${{");
		expect(opEnvAction).toContain("OP_SERVICE_ACCOUNT_TOKEN: ${{ inputs.service-account-token }}");
	});
});

describe("op-env action script", () => {
	it("masks every long value before writing it to GITHUB_ENV and writes all lines", () => {
		const r = run("API_KEY=supersecretvalue\nMODE=preview\nDB=postgres://u:p@host/db?x=a=b\n");
		expect(r.code).toBe(0);
		expect(r.argv).toBe("environment read env-123 ");
		expect(r.stdout).toContain("::add-mask::supersecretvalue\n");
		expect(r.stdout).toContain("::add-mask::postgres://u:p@host/db?x=a=b\n");
		expect(r.stdout).not.toContain("::add-mask::preview");
		expect(r.githubEnv).toBe("API_KEY=supersecretvalue\nMODE=preview\nDB=postgres://u:p@host/db?x=a=b\n");
	});

	it("never prints a value other than as a mask command", () => {
		const r = run("TOKEN=abcdefghijkl\n");
		expect(r.out.replace("::add-mask::abcdefghijkl", "")).not.toContain("abcdefghijkl");
	});

	it("honours min-mask-length", () => {
		const r = run("A=abcd\n", { MIN_MASK_LENGTH: "4" });
		expect(r.stdout).toContain("::add-mask::abcd");
	});

	it("masks the last line even without a trailing newline", () => {
		const r = run("A=firstvalue1\nB=lastvalue12");
		expect(r.stdout).toContain("::add-mask::lastvalue12");
	});

	it("fails, and writes nothing, when op fails", () => {
		const r = run("", {}, "#!/bin/bash\nexit 3\n");
		expect(r.code).not.toBe(0);
		expect(r.githubEnv).toBe("");
	});
});
