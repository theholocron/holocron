import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { confirmSeam } from "./confirm-seam.js";

const confirmPrompt = vi.hoisted(() => vi.fn(async (_input: unknown) => true));
vi.mock("@inquirer/prompts", () => ({ confirm: (input: unknown) => confirmPrompt(input) }));

function context(print = vi.fn()): InstanceSeamContext {
	return { cwd: "/repo", dryRun: false, tokens: {}, print };
}

describe("confirmSeam", () => {
	it("prints what will be written, then asks, and returns the answer", async () => {
		const print = vi.fn();
		const ask = vi.fn(async () => false);
		const answer = await confirmSeam(context(print), ["write CRON_SECRET", "write 2 more"], {
			isTTY: () => true,
			ask,
		});
		expect(answer).toBe(false);
		expect(print.mock.calls.map((call) => call[0])).toEqual(["write CRON_SECRET", "write 2 more"]);
		expect(ask).toHaveBeenCalledWith("Make these changes?");
	});

	it("returns yes when the person says yes", async () => {
		expect(await confirmSeam(context(), [], { isTTY: () => true, ask: async () => true })).toBe(true);
	});

	it("throws NonInteractiveError, after printing, when there is no terminal", async () => {
		const print = vi.fn();
		const ask = vi.fn();
		const err = await confirmSeam(context(print), ["write X"], { isTTY: () => false, ask }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(NonInteractiveError);
		expect((err as Error).message).toMatch(/pass --yes/);
		expect(print).toHaveBeenCalledWith("write X");
		expect(ask).not.toHaveBeenCalled();
	});

	it("asks through the prompt library, defaulting to no", async () => {
		expect(await confirmSeam(context(), [], { isTTY: () => true })).toBe(true);
		expect(confirmPrompt).toHaveBeenCalledWith({ message: "Make these changes?", default: false });
	});

	it("reads the terminal from stdin by default", async () => {
		const stdin = process.stdin as { isTTY?: boolean };
		const was = stdin.isTTY;
		stdin.isTTY = false;
		try {
			const err = await confirmSeam(context(), []).catch((e: unknown) => e);
			expect(err).toBeInstanceOf(NonInteractiveError);
		} finally {
			stdin.isTTY = was;
		}
	});
});
