import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

const defaultExec = vi.hoisted(() => vi.fn());
vi.mock("./default-approve-exec.js", () => ({ defaultApproveExec: defaultExec }));

import type { PublicPackageEntry } from "../public-package-entry.type.js";
import type { PublishExecResult } from "../publish.type.js";
import { approveStages, isPendingStage } from "./approve-stages.js";
import type { ApproveExec } from "./approve-stages.type.js";

const packages: PublicPackageEntry[] = [
	{ name: "@theholocron/a", version: "1.0.0", dir: "./a" },
	{ name: "@theholocron/b", version: "1.0.0", dir: "./b" },
];

const block = (id: string, name: string, status = "validating") =>
	`id: ${id}\npackage name: ${name}\nversion: 1.0.0\nstatus: ${status}\n`;

const LIST = [
	block("11", "@theholocron/a"),
	block("22", "@theholocron/b", "pending"),
	block("33", "@other/c"),
	block("44", "@theholocron/a", "approved"),
	block("55", "@theholocron/b", ""),
].join("\n");

const ok = (stdout = ""): PublishExecResult => ({ exitCode: 0, stdout, stderr: "" });

function setup(results: { list?: PublishExecResult; version?: PublishExecResult; approve?: PublishExecResult[] } = {}) {
	const approve = [...(results.approve ?? [])];
	const calls: { cmd: string; args: string[]; opts: { cwd: string; inherit?: boolean } }[] = [];
	const exec: ApproveExec = async (cmd, args, opts) => {
		calls.push({ cmd, args, opts });
		if (args[0] === "--version") return results.version ?? ok("11.15.0\n");
		if (args[0] === "stage" && args[1] === "list") return results.list ?? ok(LIST);
		return approve.shift() ?? ok();
	};
	const lines: string[] = [];
	const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
	return {
		calls,
		lines,
		run: (input: Parameters<typeof approveStages>[0] = {}) =>
			approveStages({
				cwd: "/repo",
				exec,
				packages,
				print: (l) => lines.push(l),
				logger: logger as never,
				...input,
			}),
		approveCalls: () => calls.filter((c) => c.args[1] === "approve"),
	};
}

describe("isPendingStage", () => {
	it("treats finished statuses as not pending, and any other (even empty) as pending", () => {
		const s = (status: string) => isPendingStage({ id: "1", name: "n", version: "1", status });
		expect(["Approved", "rejected", "published", "cancelled", "canceled", "expired"].map(s)).toEqual(
			Array(6).fill(false)
		);
		expect([s("validating"), s("pending"), s(""), s("weird")]).toEqual([true, true, true, true]);
	});
});

describe("approveStages", () => {
	it("lists this repository's pending stages, then approves each with --yes (npm prompts: inherited stdio)", async () => {
		const t = setup();
		const report = await t.run({ yes: true });
		expect(report).toMatchObject({ status: "ok", approved: ["11", "22", "55"], failed: [] });
		expect(t.approveCalls().map((c) => c.args)).toEqual([
			["stage", "approve", "11"],
			["stage", "approve", "22"],
			["stage", "approve", "55"],
		]);
		expect(t.approveCalls().every((c) => c.opts.inherit === true)).toBe(true);
		const text = t.lines.join("\n");
		expect(text).toContain("validating");
		expect(text).not.toContain("@other/c");
		expect(text).toContain("3 approved, 0 failed");
	});

	it("passes --otp to each approval, pipes output, and never prints the code", async () => {
		const t = setup({
			approve: [ok(), { exitCode: 1, stdout: "bad code 123456", stderr: "EOTP 123456" }, ok()],
		});
		const report = await t.run({ yes: true, otp: "123456" });
		expect(t.approveCalls().map((c) => c.args)).toEqual([
			["stage", "approve", "11", "--otp", "123456"],
			["stage", "approve", "22", "--otp", "123456"],
			["stage", "approve", "55", "--otp", "123456"],
		]);
		expect(t.approveCalls().every((c) => c.opts.inherit === false)).toBe(true);
		expect(report).toMatchObject({ status: "fail", approved: ["11", "55"], failed: ["22"] });
		const text = t.lines.join("\n");
		expect(text).not.toContain("123456");
		expect(text).toContain("--otp ***");
		expect(text).toContain("2 approved, 1 failed");
	});

	it("keeps going after a failure without an otp and fails the run", async () => {
		const t = setup({ approve: [{ exitCode: 1, stdout: "", stderr: "" }] });
		const report = await t.run({ yes: true });
		expect(t.approveCalls()).toHaveLength(3);
		expect(report).toMatchObject({ status: "fail", message: "1 stage(s) not approved", failed: ["11"] });
	});

	it("is a success row when nothing is pending", async () => {
		const t = setup({ list: ok(block("33", "@other/c") + block("44", "@theholocron/a", "published")) });
		const report = await t.run();
		expect(report).toMatchObject({ status: "ok", approved: [] });
		expect(t.approveCalls()).toHaveLength(0);
		expect(t.lines.join("\n")).toContain("no pending stages");
	});

	it("dry run lists what it would approve (redacting the code) and approves nothing", async () => {
		const t = setup();
		const report = await t.run({ dryRun: true, otp: "123456" });
		expect(report.status).toBe("dry-run");
		expect(t.approveCalls()).toHaveLength(0);
		const text = t.lines.join("\n");
		expect(text).toContain("would run: npm stage approve 11 --otp ***");
		expect(text).not.toContain("123456");
		const plain = setup();
		await plain.run({ dryRun: true });
		expect(plain.lines.join("\n")).toContain("would run: npm stage approve 22");
	});

	it("refuses without --yes and without a terminal", async () => {
		const t = setup();
		const err = await t.run().catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
		expect(t.approveCalls()).toHaveLength(0);
	});

	it("asks once on a terminal: yes approves, no approves nothing", async () => {
		const yes = setup();
		const confirm = vi.fn(async () => true);
		await yes.run({ confirm });
		expect(confirm).toHaveBeenCalledTimes(1);
		expect(yes.approveCalls()).toHaveLength(3);

		const no = setup();
		const report = await no.run({ confirm: async () => false });
		expect(report).toMatchObject({ status: "ok", approved: [] });
		expect(no.approveCalls()).toHaveLength(0);
		expect(no.lines.join("\n")).toContain("nothing approved");
	});

	it("stops with a failing row when npm is too old or gives no version", async () => {
		const old = setup({ version: ok("11.14.9\n") });
		const report = await old.run({ yes: true });
		expect(report.status).toBe("fail");
		expect(report.message).toContain("npm 11.15.0 or later (found 11.14.9)");
		expect(old.calls.some((c) => c.args[0] === "stage")).toBe(false);

		const none = setup({ version: { exitCode: 1, stdout: "", stderr: "" } });
		expect((await none.run({ yes: true })).message).toContain("(found none)");
	});

	it("stops with a failing row when npm stage list fails", async () => {
		const t = setup({ list: { exitCode: 1, stdout: "", stderr: "E401 not logged in" } });
		const report = await t.run({ yes: true });
		expect(report.status).toBe("fail");
		expect(report.message).toContain("npm stage list failed");
		expect(report.message).toContain("E401");
		expect(t.approveCalls()).toHaveLength(0);

		const quiet = setup({ list: { exitCode: 3, stdout: "", stderr: "" } });
		expect((await quiet.run({ yes: true })).message).toContain("exit 3");
	});

	it("never passes an npm token or the token variables to npm, whatever the environment holds", async () => {
		vi.stubEnv("HOLOCRON_NPM_TOKEN", "tok-secret");
		vi.stubEnv("NPM_TOKEN", "tok-secret");
		try {
			const t = setup();
			await t.run({ yes: true });
			expect(t.calls.every((c) => !("env" in c.opts))).toBe(true);
			expect(JSON.stringify(t.calls)).not.toContain("tok-secret");
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it("discovers the repository's packages from the workspace when none are given", async () => {
		const { makeTempWorkspace } = await import("../publish.fixtures.js");
		const root = makeTempWorkspace({
			"package.json": { name: "root", private: true },
			"pnpm-workspace.yaml": "packages:\n  - packages/*\n",
			"packages/a/package.json": { name: "@theholocron/a", version: "1.0.0" },
		});
		const t = setup();
		const report = await approveStages({
			cwd: root,
			yes: true,
			exec: async (cmd, args) => (args[0] === "--version" ? ok("11.15.0") : args[1] === "list" ? ok(LIST) : ok()),
			print: (l) => t.lines.push(l),
			logger: { info: vi.fn(), warn: vi.fn() } as never,
		});
		expect(report.approved).toEqual(["11"]);
	});

	it("defaults to the real npm runner, the console, the working directory and the command logger", async () => {
		defaultExec.mockResolvedValue({ exitCode: 1, stdout: "", stderr: "" });
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			const report = await approveStages();
			expect(report.status).toBe("fail");
			expect(defaultExec).toHaveBeenCalledWith("npm", ["--version"], { cwd: process.cwd() });
			expect(log).toHaveBeenCalled();
		} finally {
			log.mockRestore();
		}
	});
});
