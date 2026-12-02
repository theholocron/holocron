import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

const hasJq = spawnSync("jq", ["--version"]).status === 0;

const workflow = readFileSync(new URL("../../.github/workflows/platform.notifications.yml", import.meta.url), "utf8");

/** The `failed` job's "Word the message" script, dedented -- the real script, not a copy of it. */
function script(): string {
	const m = /id: message\n {8}run: \|\n([\s\S]*?)\n\n/.exec(workflow);
	if (!m) throw new Error("could not find the message step in platform.notifications.yml");
	return m[1]!
		.split("\n")
		.map((l) => l.replace(/^ {10}/, ""))
		.join("\n");
}

const dirs: string[] = [];
afterEach(() => {
	for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

interface Job {
	name: string;
	conclusion: string;
	html_url: string;
}

const job = (name: string, conclusion = "failure", n = 1): Job => ({
	name,
	conclusion,
	html_url: `https://github.com/o/r/actions/runs/9/job/${n}`,
});

/** Run the script with a fake `gh` that answers with `reply` (or fails) and records the endpoint it was asked for. */
function run(reply: string | null, attempt = "1") {
	const dir = mkdtempSync(join(tmpdir(), "notifications-"));
	dirs.push(dir);
	const out = join(dir, "output");
	const asked = join(dir, "asked");
	writeFileSync(join(dir, "reply.json"), reply ?? "");
	writeFileSync(
		join(dir, "gh"),
		`#!/bin/bash\nprintf '%s' "$2" > "${asked}"\n${reply === null ? "exit 1" : `cat "${join(dir, "reply.json")}"`}\n`
	);
	chmodSync(join(dir, "gh"), 0o755);
	writeFileSync(out, "");
	const r = spawnSync("bash", ["-e", "-o", "pipefail", "-c", script()], {
		env: {
			PATH: `${dir}:${process.env["PATH"]}`,
			GITHUB_REPOSITORY: "o/r",
			GITHUB_OUTPUT: out,
			WORKFLOW: "release",
			FILE: ".github/workflows/ci.release.yml",
			BRANCH: "alpha",
			URL: "https://github.com/o/r/actions/runs/9",
			ATTEMPT: attempt,
			RUN_ID: "9",
		},
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
	const raw = readFileSync(out, "utf8");
	const text = /^text<<HOLOCRON_EOF\n([\s\S]*)\nHOLOCRON_EOF\n$/.exec(raw)?.[1];
	return { code: r.status, text, asked: readFileSync(asked, "utf8") };
}

const jobs = (list: Job[]) => JSON.stringify({ total_count: list.length, jobs: list });
const line = "❌ o/r: release (ci.release.yml) failed on alpha — <https://github.com/o/r/actions/runs/9>";

describe("platform.notifications.yml", () => {
	it("grants actions: read to the failed-run job, and to no other job or the workflow", () => {
		expect(workflow).toMatch(/^permissions: \{\}$/m);
		expect(workflow.match(/actions: read/g)).toHaveLength(2); // the header comment and the job
		expect(/ {4}permissions:\n {6}actions: read\n {4}env:/.exec(workflow)).not.toBeNull();
	});
});

describe.skipIf(!hasJq)("failed-run message", () => {
	it("names the one failing job, with a link", () => {
		const r = run(jobs([job("Build"), job("Lint", "success", 2)]));
		expect(r.code).toBe(0);
		expect(r.text).toBe(`${line}\nFailed jobs:\n• [Build](<https://github.com/o/r/actions/runs/9/job/1>)`);
		expect(r.asked).toBe("repos/o/r/actions/runs/9/attempts/1/jobs?per_page=100");
	});

	it("names several, counting a timed-out job and skipping cancelled and skipped ones", () => {
		const r = run(
			jobs([
				job("A"),
				job("B", "timed_out", 2),
				job("C", "cancelled", 3),
				job("D", "skipped", 4),
				job("E", "failure", 5),
			])
		);
		expect(r.text).toContain("• [A](");
		expect(r.text).toContain("• [B](");
		expect(r.text).toContain("• [E](");
		expect(r.text).not.toContain("[C]");
		expect(r.text).not.toContain("[D]");
		expect(r.text).not.toContain("more");
	});

	it("names five and says how many more beyond that", () => {
		const r = run(jobs(Array.from({ length: 8 }, (_, i) => job(`J${i}`, "failure", i))));
		expect(r.text!.match(/^• /gm)).toHaveLength(5);
		expect(r.text).toContain("[J4]");
		expect(r.text).not.toContain("[J5]");
		expect(r.text!.endsWith("\nand 3 more")).toBe(true);
	});

	it("shows exactly five with no 'more' line", () => {
		const r = run(jobs(Array.from({ length: 5 }, (_, i) => job(`J${i}`))));
		expect(r.text!.match(/^• /gm)).toHaveLength(5);
		expect(r.text).not.toContain("more");
	});

	it("falls back to today's message when no job is found", () => {
		expect(run(jobs([job("Lint", "success")])).text).toBe(line);
		expect(run(jobs([])).text).toBe(line);
	});

	it("falls back to today's message when the jobs cannot be read", () => {
		const failed = run(null);
		expect(failed.code).toBe(0);
		expect(failed.text).toBe(line);
		expect(run("<html>not json</html>").text).toBe(line);
	});

	it("asks for the attempt that failed and says so on a rerun", () => {
		const r = run(jobs([job("Build")]), "3");
		expect(r.asked).toBe("repos/o/r/actions/runs/9/attempts/3/jobs?per_page=100");
		expect(r.text!.startsWith(`${line} (attempt 3)\nFailed jobs:`)).toBe(true);
	});

	it("keeps a long or odd name from breaking the link, and the post inside Discord's 2000 characters", () => {
		const odd = run(jobs([job("a [b](c)\nd\re")]));
		expect(odd.text).toContain("• [a  b (c) d e](<");
		const long = run(jobs(Array.from({ length: 9 }, (_, i) => job("x".repeat(300), "failure", i))));
		expect(long.text!.match(/^• \[x{80}\]\(</gm)).toHaveLength(5);
		expect(long.text!.length).toBeLessThan(1900);
	});
});

/** The `deployed` job's "Word the message" script, dedented. */
function deployedScript(): string {
	const m = /\n {2}deployed:\n[\s\S]*?id: message\n {8}run: \|\n([\s\S]*?)\n\n/.exec(workflow);
	if (!m) throw new Error("could not find the deployed job's message step");
	return m[1]!
		.split("\n")
		.map((l) => l.replace(/^ {10}/, ""))
		.join("\n");
}

/** A reply for the fake `gh`: JSON text, or `null` for a failed call. */
type Reply = string | null;

/** Run the deployed job's script with a fake `gh` that answers the deployments and the statuses calls separately. */
function runDeployed(deployments: Reply, statuses: Reply, event = "push", byId: Record<number, string> = {}) {
	const dir = mkdtempSync(join(tmpdir(), "notifications-"));
	dirs.push(dir);
	const out = join(dir, "output");
	const asked = join(dir, "asked");
	const canary = join(dir, "canary");
	writeFileSync(join(dir, "deployments.json"), deployments ?? "");
	writeFileSync(join(dir, "statuses.json"), statuses ?? "");
	for (const [id, list] of Object.entries(byId)) writeFileSync(join(dir, `statuses-${id}.json`), list);
	const answer = (reply: Reply, file: string) => (reply === null ? "exit 1" : `cat "${join(dir, file)}"`);
	writeFileSync(
		join(dir, "gh"),
		`#!/bin/bash\nprintf '%s\\n' "$2" >> "${asked}"\ncase "$2" in\n*/deployments/*/statuses*) f="${dir}/statuses-$(echo "$2" | cut -d/ -f5).json"; if [ -f "$f" ]; then cat "$f"; else ${answer(statuses, "statuses.json")}; fi ;;\n*) ${answer(deployments, "deployments.json")} ;;\nesac\n`
	);
	chmodSync(join(dir, "gh"), 0o755);
	writeFileSync(out, "");
	const r = spawnSync("bash", ["-e", "-o", "pipefail", "-c", deployedScript()], {
		env: {
			PATH: `${dir}:${process.env["PATH"]}`,
			GITHUB_REPOSITORY: "o/r",
			GITHUB_OUTPUT: out,
			WORKFLOW: "deploy-preview",
			FILE: ".github/workflows/ci.deploy-preview.yml",
			BRANCH: "feat/x",
			EVENT: event,
			URL: "https://github.com/o/r/actions/runs/9",
			SHA: "abc123",
			CANARY: canary,
		},
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
	const text = /^text=(.*)\n$/.exec(readFileSync(out, "utf8"))?.[1];
	return {
		code: r.status,
		text,
		stdout: r.stdout,
		asked: existsSync(asked) ? readFileSync(asked, "utf8") : "",
		canary,
	};
}

const base =
	"✅ o/r: deploy-preview (ci.deploy-preview.yml) succeeded on feat/x — <https://github.com/o/r/actions/runs/9>";
const deployments = JSON.stringify([
	{ id: 1, created_at: "2026-01-01T00:00:00Z" },
	{ id: 2, created_at: "2026-01-02T00:00:00Z" },
]);
const status = (state: string, environment_url: string | null, created_at: string) => ({
	state,
	environment_url,
	created_at,
});
const statuses = (...list: ReturnType<typeof status>[]) => JSON.stringify(list);

describe("platform.notifications.yml deployed job", () => {
	it("grants deployments: read to the deployed job only", () => {
		expect(workflow.match(/deployments: read/g)).toHaveLength(1);
		expect(/ {4}permissions:\n {6}deployments: read\n {4}env:/.exec(workflow)).not.toBeNull();
	});
});

describe.skipIf(!hasJq)("deploy message link", () => {
	it("adds the newest status's URL in angle brackets, from the newest deployment of the commit", () => {
		const r = runDeployed(
			deployments,
			statuses(
				status("success", "https://old.example.com", "2026-01-02T00:00:00Z"),
				status("success", "https://pr-1.example.com/app", "2026-01-02T00:05:00Z")
			)
		);
		expect(r.code).toBe(0);
		expect(r.text).toBe(`${base} · deployed to <https://pr-1.example.com/app>`);
		expect(r.asked).toBe(
			"repos/o/r/deployments?sha=abc123&per_page=20\nrepos/o/r/deployments/2/statuses?per_page=30\n"
		);
	});

	it("does not use an older URL when the newest status is a failure, inactive or has no URL", () => {
		for (const newest of [
			status("failure", "https://failed.example.com", "2026-01-02T00:09:00Z"),
			status("inactive", "https://gone.example.com", "2026-01-02T00:09:00Z"),
			status("success", null, "2026-01-02T00:10:00Z"),
			status("success", "", "2026-01-02T00:11:00Z"),
		]) {
			const r = runDeployed(
				deployments,
				statuses(status("success", "https://old.example.com", "2026-01-02T00:00:00Z"), newest)
			);
			expect(r.text).toBe(base);
			expect(r.stdout).toContain("::notice::No deployment URL");
		}
	});

	it("tries an older deployment when the newest has no link", () => {
		const r = runDeployed(deployments, null, "push", {
			2: statuses(status("failure", null, "2026-01-02T00:00:00Z")),
			1: statuses(status("success", "https://one.example.com", "2026-01-01T00:00:00Z")),
		});
		expect(r.text).toBe(`${base} · deployed to <https://one.example.com>`);
		expect(r.asked).toBe(
			"repos/o/r/deployments?sha=abc123&per_page=20\nrepos/o/r/deployments/2/statuses?per_page=30\nrepos/o/r/deployments/1/statuses?per_page=30\n"
		);
	});

	it("looks at no more than five deployments", () => {
		const many = JSON.stringify(
			Array.from({ length: 8 }, (_, i) => ({ id: i + 1, created_at: `2026-01-0${i + 1}T00:00:00Z` }))
		);
		const r = runDeployed(many, statuses(status("failure", null, "2026-01-02T00:00:00Z")));
		expect(r.asked.trim().split("\n")).toHaveLength(6);
	});

	it("says it is for a pull request when the run was one", () => {
		const r = runDeployed(
			deployments,
			statuses(status("success", "https://x.example.com", "2026-01-02T00:00:00Z")),
			"pull_request"
		);
		expect(r.text).toBe(
			"✅ o/r: deploy-preview (ci.deploy-preview.yml) succeeded for a pull request (feat/x) — <https://github.com/o/r/actions/runs/9> · deployed to <https://x.example.com>"
		);
	});

	it("posts as before, with a notice, when there is no deployment", () => {
		for (const none of ["[]", "{}", "not json"]) {
			const r = runDeployed(none, null);
			expect(r.code).toBe(0);
			expect(r.text).toBe(base);
			expect(r.stdout).toContain("::notice::No deployment URL");
			expect(r.asked).toBe("repos/o/r/deployments?sha=abc123&per_page=20\n");
		}
	});

	it("posts as before when no status succeeded or none has a URL", () => {
		for (const list of [
			statuses(status("failure", "https://x.example.com", "2026-01-02T00:00:00Z")),
			statuses(status("success", null, "2026-01-02T00:00:00Z")),
			"[]",
			"not json",
		]) {
			const r = runDeployed(deployments, list);
			expect(r.code).toBe(0);
			expect(r.text).toBe(base);
			expect(r.stdout).toContain("::notice::No deployment URL");
		}
	});

	it("posts as before when the API fails, for either call", () => {
		for (const [d, s] of [
			[null, null],
			[deployments, null],
		] as const) {
			const r = runDeployed(d, s);
			expect(r.code).toBe(0);
			expect(r.text).toBe(base);
			expect(r.stdout).toContain("::notice::");
		}
	});

	it("ignores a URL that is not https, has a space, an angle bracket or is too long", () => {
		const urls = [
			"http://x.example.com",
			"ftp://x.example.com",
			"x.example.com",
			"https://",
			"https://x.example.com/a b",
			"https://x.example.com/a\nb",
			"https://x.example.com/a\tb",
			"https://x.example.com/>a",
			"https://x.example.com/<a",
			`https://x.example.com/${"a".repeat(300)}`,
		];
		for (const url of urls) {
			const r = runDeployed(deployments, statuses(status("success", url, "2026-01-02T00:00:00Z")));
			expect(r.code).toBe(0);
			expect(r.text).toBe(base);
			expect(r.stdout).toContain("is not a plain https URL");
		}
	});

	it("keeps a quote or a shell metacharacter in the URL as plain text, never run", () => {
		const url = "https://x.example.com/?a=\"b\"&c='d';$(touch${IFS}$CANARY)`touch${IFS}$CANARY`|x>y";
		const hostile = runDeployed(deployments, statuses(status("success", url, "2026-01-02T00:00:00Z")));
		expect(hostile.code).toBe(0);
		expect(existsSync(hostile.canary)).toBe(false);
		expect(hostile.text).toBe(base); // the `>` makes it refused
		const quoted = "https://x.example.com/?a=\"b\"&c='d';$(touch${IFS}$CANARY)`touch${IFS}$CANARY`|x";
		const r = runDeployed(deployments, statuses(status("success", quoted, "2026-01-02T00:00:00Z")));
		expect(r.code).toBe(0);
		expect(existsSync(r.canary)).toBe(false);
		expect(r.text).toBe(`${base} · deployed to <${quoted}>`);
	});
});
