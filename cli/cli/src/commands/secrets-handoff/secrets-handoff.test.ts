import { mkdtempSync, openSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FileIdentity } from "@theholocron/kyber/secrets";
import { describe, expect, it, vi } from "vitest";

import { handOffSecrets } from "./secrets-handoff.js";

// Obviously fake values: a real one is a credential.
const FAKE_A = "fake-value-aaaa";
const FAKE_B = "fake-value-bbbb";
const identity: FileIdentity = { dev: 1, ino: 2, fd: -1 };

function run(over: Partial<Parameters<typeof handOffSecrets>[0]> = {}) {
	const printed: string[] = [];
	const writeFile = vi.fn((_path: string, _text: string, _force: boolean) => identity);
	const shred = vi.fn(() => "deleted" as const);
	const input = {
		entries: [
			{ name: "CRON_SECRET", value: FAKE_A },
			{ name: "SENTINEL_WEBHOOK_SECRET", value: FAKE_B },
		],
		base: "/repo",
		print: (line: string) => printed.push(line),
		interactive: true,
		makeDir: () => undefined,
		isIgnored: () => "ignored" as const,
		writeFile,
		shred,
		waitForImport: async () => undefined,
		platform: "darwin",
		...over,
	};
	return { result: handOffSecrets(input), printed, writeFile, shred };
}

describe("handOffSecrets", () => {
	it("writes one NAME=value line per entry to the private file, never overwriting, then deletes it after the import", async () => {
		const { result, writeFile, shred } = run();
		expect(await result).toEqual({ status: "ok", written: ["CRON_SECRET", "SENTINEL_WEBHOOK_SECRET"] });
		expect(writeFile).toHaveBeenCalledWith(
			"/repo/.holocron/.private/.credentials",
			`CRON_SECRET=${FAKE_A}\nSENTINEL_WEBHOOK_SECRET=${FAKE_B}\n`,
			false
		);
		expect(shred).toHaveBeenCalledOnce();
	});

	it("never prints a value, and names every name and the Environment when it is given", async () => {
		const { result, printed } = run({ environment: "theholocron/holocron - preview" });
		await result;
		const text = printed.join("\n");
		expect(text).not.toContain(FAKE_A);
		expect(text).not.toContain(FAKE_B);
		expect(text).toContain("CRON_SECRET, SENTINEL_WEBHOOK_SECRET");
		expect(text).toContain("`theholocron/holocron - preview` Environment");
	});

	it("says the Environment is the one that holds them when none is named", async () => {
		const { result, printed } = run();
		await result;
		expect(printed.join("\n")).toContain("the Environment that holds them");
	});

	it("writes an empty value as a bare NAME= line, a slot for a person to fill, and says so for one name", async () => {
		const { result, writeFile, printed } = run({
			entries: [
				{ name: "CRON_SECRET", value: FAKE_A },
				{ name: "HOLOCRON_DISCORD_BOT_TOKEN", value: "" },
			],
		});
		expect((await result).status).toBe("ok");
		expect(writeFile.mock.calls[0]?.[1]).toBe(`CRON_SECRET=${FAKE_A}\nHOLOCRON_DISCORD_BOT_TOKEN=\n`);
		expect(printed.join("\n")).toContain("HOLOCRON_DISCORD_BOT_TOKEN is blank: fill in after the import");
	});

	it("says several blank names are blank", async () => {
		const { result, printed } = run({
			entries: [
				{ name: "A_TOKEN", value: "" },
				{ name: "B_TOKEN", value: "" },
			],
		});
		await result;
		expect(printed.join("\n")).toContain("A_TOKEN, B_TOKEN are blank: fill in after the import");
	});

	it("says nothing about blanks when every value is there", async () => {
		const { result, printed } = run();
		await result;
		expect(printed.join("\n")).not.toContain("blank");
	});

	it("leaves the file and says to delete it without a terminal", async () => {
		const path = process.platform === "win32" ? "NUL" : "/dev/null";
		const { result, printed, shred } = run({
			interactive: false,
			writeFile: () => ({ dev: 1, ino: 2, fd: openSync(path, "r") }),
		});
		expect((await result).status).toBe("ok");
		expect(shred).not.toHaveBeenCalled();
		expect(printed.join("\n")).toContain("delete it when you are done");
	});

	it("refuses an empty list, writing nothing", async () => {
		const { result, writeFile, printed } = run({ entries: [] });
		expect(await result).toEqual({ status: "fail", written: [], reason: "empty" });
		expect(writeFile).not.toHaveBeenCalled();
		expect(printed).toEqual(["nothing to hand over"]);
	});

	it.each(["", "1ABC", "A-B", "A B", "A=B"])("refuses the name %j, writing nothing", async (name) => {
		const { result, writeFile } = run({ entries: [{ name, value: FAKE_A }] });
		expect(await result).toEqual({ status: "fail", written: [], reason: "name" });
		expect(writeFile).not.toHaveBeenCalled();
	});

	it("refuses a name listed twice, without printing a value", async () => {
		const { result, writeFile, printed } = run({
			entries: [
				{ name: "CRON_SECRET", value: FAKE_A },
				{ name: "CRON_SECRET", value: FAKE_B },
			],
		});
		expect(await result).toEqual({ status: "fail", written: [], reason: "duplicate" });
		expect(writeFile).not.toHaveBeenCalled();
		expect(printed.join("\n")).toContain("CRON_SECRET is listed twice");
		expect(printed.join("\n")).not.toContain(FAKE_A);
	});

	it("refuses a value a dotenv file cannot carry, writing nothing and not printing it", async () => {
		const { result, writeFile, printed } = run({
			entries: [
				{ name: "CRON_SECRET", value: FAKE_A },
				{ name: "HARD_ONE", value: "a'b\"c`d\ne\\" },
			],
		});
		expect(await result).toEqual({ status: "fail", written: [], reason: "unsupported" });
		expect(writeFile).not.toHaveBeenCalled();
		expect(printed.join("\n")).toContain("HARD_ONE");
		expect(printed.join("\n")).not.toContain(FAKE_A);
	});

	it.each([
		["tracked", "tracked" as const],
		["unknown", "unknown" as const],
	])("refuses when git says %s", async (_label, state) => {
		const { result, writeFile, printed } = run({ isIgnored: () => state });
		expect(await result).toMatchObject({ status: "fail", reason: "not-ignored" });
		expect(writeFile).not.toHaveBeenCalled();
		expect(printed.join("\n")).toContain(state === "tracked" ? "does not ignore it" : "could not say");
	});

	it("refuses on Windows", async () => {
		const { result, writeFile } = run({ platform: "win32" });
		expect(await result).toMatchObject({ status: "fail", reason: "windows" });
		expect(writeFile).not.toHaveBeenCalled();
	});

	it("takes the platform, git's answer and the file writer from the process when none are given, and never prints a value", async () => {
		const base = mkdtempSync(join(tmpdir(), "secrets-handoff-"));
		try {
			const { result, printed } = run({
				base,
				platform: undefined,
				isIgnored: undefined,
				writeFile: undefined,
				makeDir: undefined,
				interactive: false,
			});
			expect(["ok", "fail"]).toContain((await result).status);
			expect(printed.join("\n")).not.toContain(FAKE_A);
			expect(printed.join("\n")).not.toContain(FAKE_B);
		} finally {
			rmSync(base, { recursive: true, force: true });
		}
	});

	it("says where the file is when it could not be deleted, still naming the written names and no value", async () => {
		const { result, printed } = run({
			shred: () => {
				throw new Error("busy");
			},
		});
		expect(await result).toEqual({
			status: "fail",
			written: ["CRON_SECRET", "SENTINEL_WEBHOOK_SECRET"],
			reason: "file-left",
		});
		expect(printed.join("\n")).toContain("delete it yourself");
		expect(printed.join("\n")).not.toContain(FAKE_A);
	});

	it("reports a write that does not go through, naming the file and not a value", async () => {
		const { result, printed } = run({
			writeFile: () => {
				throw new Error("EEXIST");
			},
		});
		expect(await result).toEqual({ status: "fail", written: [], reason: "write" });
		const text = printed.join("\n");
		expect(text).toContain("EEXIST");
		expect(text).not.toContain(FAKE_A);
	});
});
