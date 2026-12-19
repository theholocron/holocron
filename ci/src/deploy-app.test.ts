import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

/** The text of one job, up to the next job or the end of the file. */
function job(source: string, name: string): string {
	const m = new RegExp(`\\n {2}${name}:\\n([\\s\\S]*?)(?=\\n {2}[\\w-]+:\\n|$)`).exec(source);
	if (!m) throw new Error(`no "${name}" job`);
	return m[1]!;
}

const source = WORKFLOWS["deploy-app"] ?? "";

describe("the deploy-app reusable (#3355)", () => {
	it("asks for an approval only in the deploy job, which names the caller's Environment, after plan", () => {
		const plan = job(source, "plan");
		const deploy = job(source, "deploy");
		expect(plan).not.toContain("environment:");
		expect(deploy).toContain("environment: ${{ inputs.environment }}");
		expect(deploy).toContain("needs: plan");
		expect(deploy).toContain("needs.plan.outputs.deploy == 'true'");
	});

	it("never cancels a running deploy, and queues one per Environment", () => {
		const deploy = job(source, "deploy");
		expect(deploy).toContain("group: deploy-app-${{ inputs.environment }}");
		expect(deploy).toContain("cancel-in-progress: false");
	});

	it("reads the Vercel token as Sentinel's deploy does and grants nothing but contents: read", () => {
		const deploy = job(source, "deploy");
		expect(deploy).toContain("VERCEL_TOKEN: ${{ secrets.HOLOCRON_VERCEL_TOKEN || secrets.VERCEL_TOKEN }}");
		expect(deploy).toContain("contents: read");
		expect(job(source, "plan")).toContain("contents: read");
		expect(deploy).not.toMatch(/persist-credentials: true/);
	});

	it("hands the inputs to the shell through the environment, never by interpolation into the script", () => {
		const run = /run: \|\n\s+# `\$APPS`[\s\S]*?\n\s+(pnpm exec holocron deploy[^\n]*)/.exec(
			job(source, "deploy")
		)![1]!;
		expect(run).toBe('pnpm exec holocron deploy $APPS --env "$TARGET" --ref "$REF"');
		expect(run).not.toContain("${{");
		expect(job(source, "plan")).not.toMatch(/run: \|[\s\S]*\$\{\{ inputs/);
	});
});

describe("the migration target of the deploy job (#3383)", () => {
	it("hands the Environment secret that `migrate-secret` names to the CLI as HOLOCRON_MIGRATE_VALUE, in the deploy job only", () => {
		expect(job(source, "deploy")).toContain("HOLOCRON_MIGRATE_VALUE: ${{ secrets[inputs.migrate-secret] }}");
		expect(job(source, "plan")).not.toContain("MIGRATE");
	});

	it("defaults `migrate-secret` to nothing, and never splices the secret into a script", () => {
		expect(source).toMatch(/migrate-secret:\n(?: {8}.*\n)*? {8}default: ""/);
		const run = job(source, "deploy").slice(job(source, "deploy").indexOf("run: |"));
		expect(run).not.toContain("secrets[");
		expect(run).not.toContain("MIGRATE");
	});
});

describe("the plan step's decision (#3355)", () => {
	const script = /id: plan\n[\s\S]*?run: \|\n([\s\S]*?)\n\n {2}deploy:/
		.exec(job(source, "plan") + "\n\n  deploy:")![1]!
		.split("\n")
		.map((line) => line.replace(/^ {10}/, ""))
		.join("\n");

	const git = (cwd: string, ...args: string[]) => {
		// Hermetic: the machine's own git config (commit signing, a global hooks directory) must not reach this repository.
		const hermetic = ["-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"];
		const out = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...hermetic, ...args], {
			cwd,
			encoding: "utf8",
		});
		expect(out.status, `git ${args.join(" ")}: ${out.stderr}`).toBe(0);
		return out.stdout.trim();
	};

	/** A repository whose main holds the given commit subjects, oldest first; returns it and each commit's sha. */
	function repo(subjects: string[]) {
		const dir = mkdtempSync(join(tmpdir(), "deploy-app-"));
		git(dir, "init", "-q", "-b", "main");
		const shas = subjects.map((subject, index) => {
			writeFileSync(join(dir, "file"), String(index));
			git(dir, "add", "file");
			git(dir, "commit", "-q", "-m", subject);
			return git(dir, "rev-parse", "HEAD");
		});
		return { dir, shas };
	}

	/** Runs the script in `cwd` with the workflow's inputs and returns what it wrote as outputs, and its exit status. */
	function plan(cwd: string, env: Record<string, string>) {
		const out = mkdtempSync(join(tmpdir(), "plan-out-"));
		const output = join(out, "out");
		writeFileSync(output, "");
		const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
			cwd,
			env: {
				PATH: process.env["PATH"] ?? "",
				APPS: "api web admin",
				TARGET: "production",
				INPUT_REF: "",
				RELEASE_SHA: "",
				CALLER_SHA: "c".repeat(40),
				...env,
				GITHUB_OUTPUT: output,
			},
			encoding: "utf8",
		});
		const written = Object.fromEntries(
			readFileSync(output, "utf8")
				.split("\n")
				.filter(Boolean)
				.map((line) => line.split(/=(.*)/s).slice(0, 2) as [string, string])
		);
		return { status: result.status, stdout: result.stdout, written };
	}

	const sha = "0123456789abcdef0123456789abcdef01234567";

	describe("without a release", () => {
		it("deploys the ref the caller gave, or else the commit it ran on", () => {
			const cwd = mkdtempSync(join(tmpdir(), "plain-"));
			expect(plan(cwd, { INPUT_REF: sha }).written).toEqual({ deploy: "true", ref: sha });
			expect(plan(cwd, {}).written).toEqual({ deploy: "true", ref: "c".repeat(40) });
		});

		it("accepts the preview target and a branch name", () => {
			const cwd = mkdtempSync(join(tmpdir(), "plain-"));
			expect(plan(cwd, { TARGET: "preview", INPUT_REF: "release/1.x" }).written).toEqual({
				deploy: "true",
				ref: "release/1.x",
			});
		});

		it("refuses a target that is neither production nor preview", () => {
			const cwd = mkdtempSync(join(tmpdir(), "plain-"));
			const result = plan(cwd, { TARGET: "staging" });
			expect(result.status).toBe(1);
			expect(result.stdout).toContain("target is production or preview");
			expect(result.written).toEqual({});
		});

		it("refuses apps and a ref that are not plain names, so nothing reaches the shell", () => {
			const cwd = mkdtempSync(join(tmpdir(), "plain-"));
			const badApps = ["", "api; rm -x", "api  web", "$(id)", "api\nweb"];
			expect(badApps.map((apps) => plan(cwd, { APPS: apps }).status)).toEqual(badApps.map(() => 1));
			const badRefs = ["abc def", "$(id)", "a;b", "a`b`"];
			expect(badRefs.map((ref) => plan(cwd, { INPUT_REF: ref }).status)).toEqual(badRefs.map(() => 1));
		});
	});

	describe("after a release run", () => {
		it("deploys the release commit that sits on top of the commit the release ran on", () => {
			const { dir, shas } = repo(["feat: a", "fix: b", "chore(release): 1.2.0 [skip ci]"]);
			const result = plan(dir, { RELEASE_SHA: shas[1]! });
			expect(result.status).toBe(0);
			expect(result.written).toEqual({ deploy: "true", ref: shas[2] });
		});

		it("deploys the last of several release commits, a group's and the repository's", () => {
			const { dir, shas } = repo([
				"feat: a",
				"chore(release): clients 2.11.0 [skip ci]",
				"chore(release): 6.13.0 [skip ci]",
			]);
			expect(plan(dir, { RELEASE_SHA: shas[0]! }).written).toEqual({ deploy: "true", ref: shas[2] });
		});

		it("deploys nothing when the release released nothing, so no approval is asked for", () => {
			const { dir, shas } = repo(["feat: a", "docs: b"]);
			const result = plan(dir, { RELEASE_SHA: shas[1]! });
			expect(result.status).toBe(0);
			expect(result.written).toEqual({ deploy: "false", ref: "" });
			expect(result.stdout).toContain("nothing was released");
		});

		it("deploys nothing when the branch moved on without a release commit right after the release's commit", () => {
			const { dir, shas } = repo(["feat: a", "feat: b", "chore(release): 1.2.0 [skip ci]"]);
			expect(plan(dir, { RELEASE_SHA: shas[0]! }).written).toEqual({ deploy: "false", ref: "" });
		});

		it("stops at the first commit that is not a release commit", () => {
			const { dir, shas } = repo([
				"feat: a",
				"chore(release): 1.2.0 [skip ci]",
				"feat: later",
				"chore(release): 1.3.0",
			]);
			expect(plan(dir, { RELEASE_SHA: shas[0]! }).written).toEqual({ deploy: "true", ref: shas[1] });
		});

		it("deploys nothing for a commit that is no longer on the branch, or that is the tip", () => {
			const { dir, shas } = repo(["feat: a", "chore(release): 1.2.0 [skip ci]"]);
			expect(plan(dir, { RELEASE_SHA: shas[1]! }).written).toEqual({ deploy: "false", ref: "" });
			const gone = plan(dir, { RELEASE_SHA: "f".repeat(40) });
			expect(gone.status).toBe(0);
			expect(gone.written).toEqual({ deploy: "false", ref: "" });
			expect(gone.stdout).toContain("not on the release branch");
		});

		it("ignores a ref the caller gave: the release decides the commit", () => {
			const { dir, shas } = repo(["feat: a", "chore(release): 1.2.0 [skip ci]"]);
			expect(plan(dir, { RELEASE_SHA: shas[0]!, INPUT_REF: sha }).written.ref).toBe(shas[1]);
		});

		it("does not take a commit that only mentions a release in its body or later in its subject", () => {
			const { dir, shas } = repo(["feat: a", "docs: about chore(release): commits"]);
			expect(plan(dir, { RELEASE_SHA: shas[0]! }).written.deploy).toBe("false");
		});
	});

	it("is the script of the plan step, not an empty match", () => {
		expect(script).toContain("git rev-list --first-parent --reverse");
	});
});
