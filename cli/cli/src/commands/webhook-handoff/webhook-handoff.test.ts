import { mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FileIdentity } from "@theholocron/kyber/secrets";
import { describe, expect, it, vi } from "vitest";

import { handOffWebhooks } from "./webhook-handoff.js";

// An obviously fake address: a real webhook URL is a credential.
const FAKE = "https://hook.invalid/api/webhooks/0/not-a-token";
const identity: FileIdentity = { dev: 1, ino: 2, fd: -1 };

function run(over: Partial<Parameters<typeof handOffWebhooks>[0]> = {}) {
	const printed: string[] = [];
	const writeFile = vi.fn((_path: string, _text: string, _force: boolean) => identity);
	const shred = vi.fn(() => "deleted" as const);
	const input = {
		webhooks: [{ secret: "HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG", url: FAKE }],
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
	return { result: handOffWebhooks(input), printed, writeFile, shred };
}

describe("handOffWebhooks", () => {
	it("writes NAME=url to the private file, never overwriting, then deletes it after the import", async () => {
		const { result, printed, writeFile, shred } = run();
		expect(await result).toEqual({ status: "ok", written: ["HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG"] });
		expect(writeFile).toHaveBeenCalledWith(
			"/repo/.holocron/.private/.credentials",
			`HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG=${FAKE}\n`,
			false
		);
		expect(shred).toHaveBeenCalledOnce();
		expect(printed.join("\n")).toContain("HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG");
		expect(printed.join("\n")).not.toContain("hook.invalid");
	});

	it("writes several webhooks in name order", async () => {
		const { result, writeFile } = run({
			webhooks: [
				{ secret: "B_HOOK", url: FAKE },
				{ secret: "A_HOOK", url: FAKE },
			],
		});
		expect(await result).toMatchObject({ written: ["A_HOOK", "B_HOOK"] });
		expect(writeFile.mock.calls[0]![1]).toBe(`A_HOOK=${FAKE}\nB_HOOK=${FAKE}\n`);
	});

	it("leaves the file and says to delete it without a terminal", async () => {
		const { result, printed, shred } = run({
			interactive: false,
			writeFile: () => ({ dev: 1, ino: 2, fd: openSync("/dev/null", "r") }),
		});
		expect((await result).status).toBe("ok");
		expect(shred).not.toHaveBeenCalled();
		expect(printed.join("\n")).toContain("delete it when you are done");
	});

	it("is a skip when there is nothing to hand over", async () => {
		const { result, writeFile } = run({ webhooks: [] });
		expect((await result).status).toBe("skip");
		expect(writeFile).not.toHaveBeenCalled();
	});

	it.each([
		["tracked", "tracked" as const],
		["unknown", "unknown" as const],
	])("refuses when git says %s", async (_label, state) => {
		const { result, writeFile, printed } = run({ isIgnored: () => state });
		expect(await result).toMatchObject({ status: "fail", reason: "not-ignored" });
		expect(writeFile).not.toHaveBeenCalled();
		expect(printed.join("\n")).not.toContain("hook.invalid");
	});

	it("refuses on Windows", async () => {
		const { result, writeFile } = run({ platform: "win32" });
		expect(await result).toMatchObject({ status: "fail", reason: "windows" });
		expect(writeFile).not.toHaveBeenCalled();
	});

	it("fails when two channels hand over the same secret name", async () => {
		const { result } = run({
			webhooks: [
				{ secret: "SAME", url: FAKE },
				{ secret: "SAME", url: FAKE },
			],
		});
		expect(await result).toMatchObject({ status: "fail", reason: "collision" });
	});

	it("fails when the address cannot be carried by a dotenv file", async () => {
		const { result, printed } = run({ webhooks: [{ secret: "X", url: "a'b\"c`d\ne\\" }] });
		expect(await result).toMatchObject({ status: "fail", reason: "unsupported" });
		expect(printed.join("\n")).toContain("X:");
	});

	it("fails without echoing the URL when the file cannot be written", async () => {
		const { result, printed } = run({
			writeFile: () => {
				throw new Error("EEXIST");
			},
		});
		expect(await result).toMatchObject({ status: "fail", reason: "write" });
		expect(printed.join("\n")).not.toContain("hook.invalid");
	});

	it("says where the file is when it could not be deleted", async () => {
		const { result, printed } = run({
			shred: () => {
				throw new Error("busy");
			},
		});
		expect(await result).toMatchObject({ status: "fail", reason: "file-left" });
		expect(printed.join("\n")).not.toContain(FAKE);
	});

	it("writes with the real file writer when none is given", async () => {
		const base = mkdtempSync(join(tmpdir(), "webhook-handoff-"));
		try {
			const { result } = run({ base, writeFile: undefined, makeDir: undefined, interactive: false });
			expect((await result).status).toBe("ok");
			expect(readFileSync(join(base, ".holocron/.private/.credentials"), "utf8")).toBe(
				`HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG=${FAKE}\n`
			);
		} finally {
			rmSync(base, { recursive: true, force: true });
		}
	});

	it("takes the platform and git's answer from the process when none are given, and never prints the URL", async () => {
		const base = mkdtempSync(join(tmpdir(), "webhook-handoff-"));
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
			expect(printed.join("\n")).not.toContain(FAKE);
		} finally {
			rmSync(base, { recursive: true, force: true });
		}
	});
});
