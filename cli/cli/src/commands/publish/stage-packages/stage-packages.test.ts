import { describe, expect, it } from "vitest";

import type { PublicPackageEntry } from "../public-package-entry.type.js";
import type { PublishExecResult } from "../publish.type.js";
import { NPM_AUTH_ENV_KEY, stagePackages } from "./index.js";

const TOKEN = "npm_SECRETTOKENVALUE123";
const ID = "790be6b3-a8cf-4a72-b0e3-556c69ae7e56";
const ENTRIES: readonly PublicPackageEntry[] = [{ name: "@theholocron/foo", version: "1.0.0", dir: "./packages/foo" }];

type Reply = PublishExecResult;

/** An exec that answers `pnpm pack` and `npm stage publish` from the two given replies. */
function execWith(pack: Reply, stage: Reply, list: Reply = { exitCode: 0, stdout: "", stderr: "" }) {
	const calls: { cmd: string; args: string[]; env?: Record<string, string> }[] = [];
	const exec = async (cmd: string, args: string[], o: { cwd: string; env?: Record<string, string> }) => {
		calls.push({ cmd, args: [...args], env: o.env });
		if (cmd === "npm" && args[1] === "list") return list;
		return cmd === "pnpm" ? pack : stage;
	};
	return { exec, calls };
}

const input = (exec: ReturnType<typeof execWith>["exec"], lines: string[]) => ({
	entries: ENTRIES,
	cwd: "/tmp/test",
	tag: "latest",
	token: TOKEN,
	exec,
	print: (l: string) => lines.push(l),
});

describe("stagePackages", () => {
	it("packs, stages the tarball with the token in the environment only, and returns the stage id", async () => {
		const { exec, calls } = execWith(
			{ exitCode: 0, stdout: "noise\nfoo-1.0.0.tgz\n", stderr: "" },
			{ exitCode: 0, stdout: `+ foo@1.0.0 (staged with id ${ID})\n`, stderr: "" }
		);
		const result = await stagePackages(input(exec, []));
		expect(result).toEqual({ ok: true, staged: [{ name: "@theholocron/foo", version: "1.0.0", id: ID }] });
		const stage = calls.find((c) => c.cmd === "npm" && c.args[1] === "publish");
		expect(stage?.args.slice(0, 2)).toEqual(["stage", "publish"]);
		expect(stage?.env).toEqual({ [NPM_AUTH_ENV_KEY]: TOKEN });
		expect(JSON.stringify(calls.map((c) => c.args))).not.toContain(TOKEN);
	});

	it("fails when pack exits non-zero, and says what pack printed", async () => {
		const lines: string[] = [];
		const { exec, calls } = execWith(
			{ exitCode: 1, stdout: "", stderr: "ERR_PNPM_NOPE" },
			{ exitCode: 0, stdout: "", stderr: "" }
		);
		const result = await stagePackages(input(exec, lines));
		expect(result.ok).toBe(false);
		expect((result as { message: string }).message).toContain(
			"pack failed for @theholocron/foo@1.0.0: ERR_PNPM_NOPE"
		);
		expect(calls.some((c) => c.cmd === "npm" && c.args[1] === "publish")).toBe(false);
		expect(lines.join("\n")).toContain("ERR_PNPM_NOPE");
	});

	it("fails when pack names no tarball and prints nothing, and says no output", async () => {
		const { exec } = execWith({ exitCode: 0, stdout: "", stderr: "" }, { exitCode: 0, stdout: "", stderr: "" });
		const result = await stagePackages(input(exec, []));
		expect((result as { message: string }).message).toContain("no output");
	});

	it("fails with the exit code and a redacted message when staging exits non-zero", async () => {
		const lines: string[] = [];
		const { exec } = execWith(
			{ exitCode: 0, stdout: "foo-1.0.0.tgz", stderr: "" },
			{ exitCode: 3, stdout: "", stderr: `denied for ${TOKEN}` }
		);
		const result = await stagePackages(input(exec, lines));
		const message = (result as { message: string }).message;
		expect(message).toContain("stage failed for @theholocron/foo@1.0.0 (exit 3)");
		expect(`${message}${lines.join("\n")}`).not.toContain(TOKEN);
	});

	it("falls back to stdout, then to no output, for a failed stage's detail", async () => {
		const fromStdout = await stagePackages(
			input(
				execWith(
					{ exitCode: 0, stdout: "a.tgz", stderr: "" },
					{ exitCode: 1, stdout: "plain stdout", stderr: "" }
				).exec,
				[]
			)
		);
		expect((fromStdout as { message: string }).message).toContain("plain stdout");
		const none = await stagePackages(
			input(
				execWith({ exitCode: 0, stdout: "a.tgz", stderr: "" }, { exitCode: 1, stdout: "", stderr: "" }).exec,
				[]
			)
		);
		expect((none as { message: string }).message).toContain("no output");
	});

	it("does not upload a package that `npm stage list` already shows pending, and keeps its id", async () => {
		const lines: string[] = [];
		const { exec, calls } = execWith(
			{ exitCode: 0, stdout: "a.tgz", stderr: "" },
			{ exitCode: 0, stdout: "", stderr: "" },
			{
				exitCode: 0,
				stdout: `id: ${ID}\npackage name: @theholocron/foo\nversion: 1.0.0\nstatus: validating\n`,
				stderr: "",
			}
		);
		const result = await stagePackages(input(exec, lines));
		expect(result).toEqual({
			ok: true,
			staged: [{ name: "@theholocron/foo", version: "1.0.0", id: ID, resumed: true }],
		});
		expect(calls.some((c) => c.cmd === "pnpm")).toBe(false);
		expect(lines.join("\n")).toContain(`already staged (${ID})`);
	});

	it("stages as usual when `npm stage list` fails", async () => {
		const { exec } = execWith(
			{ exitCode: 0, stdout: "a.tgz", stderr: "" },
			{ exitCode: 0, stdout: `+ foo@1.0.0 (staged with id ${ID})`, stderr: "" },
			{ exitCode: 1, stdout: "", stderr: "nope" }
		);
		const result = await stagePackages(input(exec, []));
		expect(result.ok).toBe(true);
	});

	it("fails when staging exits zero but reports no id", async () => {
		const { exec } = execWith(
			{ exitCode: 0, stdout: "a.tgz", stderr: "" },
			{ exitCode: 0, stdout: "all fine", stderr: "" }
		);
		const result = await stagePackages(input(exec, []));
		expect((result as { message: string }).message).toContain(
			"stage did not report an id for @theholocron/foo@1.0.0"
		);
	});
});
