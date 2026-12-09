import { describe, expect, it, vi } from "vitest";
import type { Argv } from "yargs";

import { cutoverCommand } from "./cutover.command.js";

describe("cutover", () => {
	it("is the cutover verb, with circleci and the menu fallback under it", () => {
		const command = vi.fn();
		const y = { command } as unknown as Argv;
		command.mockReturnValue(y);

		(cutoverCommand.builder as (y: Argv) => unknown)(y);

		expect(cutoverCommand.command).toBe("cutover");
		expect(command.mock.calls.map(([module]) => (module as { command: string }).command)).toEqual([
			"circleci",
			expect.stringContaining("$0"),
		]);
	});

	it("does nothing itself: a bare call opens the menu through its $0 child", () => {
		expect((cutoverCommand.handler as () => unknown)()).toBeUndefined();
	});
});
