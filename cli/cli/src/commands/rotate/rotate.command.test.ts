import { describe, expect, it, vi } from "vitest";
import type { Argv } from "yargs";

import { rotateCommand } from "./rotate.command.js";

describe("rotate", () => {
	it("is the rotate verb, with tokens and the menu fallback under it", () => {
		const command = vi.fn();
		const y = { command } as unknown as Argv;
		command.mockReturnValue(y);

		(rotateCommand.builder as (y: Argv) => unknown)(y);

		expect(rotateCommand.command).toBe("rotate");
		expect(command.mock.calls.map(([module]) => (module as { command: string }).command)).toEqual([
			"tokens",
			expect.stringContaining("$0"),
		]);
	});

	it("does nothing itself: a bare call opens the menu through its $0 child", () => {
		expect((rotateCommand.handler as () => unknown)()).toBeUndefined();
	});
});
