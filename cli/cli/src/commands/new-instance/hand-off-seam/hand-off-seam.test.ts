import { describe, expect, it, vi } from "vitest";

import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { handOffSeam } from "./hand-off-seam.js";

const CONTEXT: InstanceSeamContext = { cwd: "/repo/apps/sentinel", dryRun: false, tokens: {}, print: vi.fn() };
const ENTRIES = [
	{ name: "CRON_SECRET", value: "made-up" },
	{ name: "HOLOCRON_USER_SYNC_TOKEN", value: "" },
];

function deps(result: { status: "ok" | "fail"; written: string[]; reason?: string } | Error) {
	return {
		handOffSecrets: vi.fn(async (_input: unknown) => {
			if (result instanceof Error) throw result;
			return result;
		}),
		findRoot: vi.fn(() => "/repo"),
		interactive: vi.fn(() => true),
	};
}

describe("handOffSeam", () => {
	it("hands the entries to the one import file under the repository root and reports ok", async () => {
		const d = deps({ status: "ok", written: ["CRON_SECRET", "HOLOCRON_USER_SYNC_TOKEN"] });
		expect(await handOffSeam(CONTEXT, ENTRIES, "o/r - preview", d as never)).toEqual({ status: "ok" });
		expect(d.findRoot).toHaveBeenCalledWith("/repo/apps/sentinel");
		expect(d.handOffSecrets).toHaveBeenCalledWith({
			entries: ENTRIES,
			base: "/repo",
			print: CONTEXT.print,
			environment: "o/r - preview",
			interactive: true,
		});
	});

	it("fails with the reason when the file was not handed over, and never returns a value", async () => {
		const d = deps({ status: "fail", written: [], reason: "not-ignored" });
		const outcome = await handOffSeam(CONTEXT, ENTRIES, "o/r - preview", d as never);
		expect(outcome).toEqual({ status: "fail", message: "the import file was not handed over (not-ignored)" });
		expect(JSON.stringify(outcome)).not.toContain("made-up");
	});

	it("fails without a reason when the hand-off gave none", async () => {
		const outcome = await handOffSeam(
			CONTEXT,
			ENTRIES,
			"o/r - preview",
			deps({ status: "fail", written: [] }) as never
		);
		expect(outcome).toEqual({ status: "fail", message: "the import file was not handed over" });
	});

	it("fails, rather than throws, when the hand-off throws", async () => {
		const outcome = await handOffSeam(CONTEXT, ENTRIES, "o/r", deps(new Error("disk full")) as never);
		expect(outcome).toEqual({ status: "fail", message: "disk full" });
	});

	it("asks the terminal by default", async () => {
		const stdin = process.stdin as { isTTY?: boolean };
		const was = stdin.isTTY;
		stdin.isTTY = true;
		try {
			const d = deps({ status: "ok", written: [] });
			await handOffSeam(CONTEXT, ENTRIES, "o/r", {
				handOffSecrets: d.handOffSecrets,
				findRoot: d.findRoot,
			} as never);
			expect(d.handOffSecrets).toHaveBeenCalledWith(expect.objectContaining({ interactive: true }));
		} finally {
			stdin.isTTY = was;
		}
	});

	it("finds the repository root from the working directory by default", async () => {
		const d = deps({ status: "ok", written: [] });
		await handOffSeam({ ...CONTEXT, cwd: process.cwd() }, ENTRIES, "o/r", {
			handOffSecrets: d.handOffSecrets,
			interactive: d.interactive,
		} as never);
		const base = (d.handOffSecrets.mock.calls[0]?.[0] as { base: string }).base;
		expect(base.length).toBeGreaterThan(0);
	});
});
