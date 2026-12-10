import { afterEach, describe, expect, it, vi } from "vitest";

const launchGroupMenu = vi.hoisted(() => vi.fn());
vi.mock("../group-menu/index.js", () => ({ launchGroupMenu }));

import { runCommand } from "../run-command.testing.js";
import { cutoverCommand } from "./cutover.command.js";

afterEach(() => {
	vi.clearAllMocks();
	vi.restoreAllMocks();
	process.exitCode = undefined;
});

describe("cutover", () => {
	it("opens the menu at the group when typed bare", async () => {
		await runCommand(cutoverCommand, ["cutover"]);
		expect(launchGroupMenu).toHaveBeenCalledWith("cutover", expect.anything());
	});

	it("names the supported capabilities for any other one, even with flags after it", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		await runCommand(cutoverCommand, ["cutover", "deployment", "--to", "x"]);
		expect(error).toHaveBeenCalledWith("cannot cut over `deployment`; supported: ci");
		expect(process.exitCode).toBe(1);
		expect(launchGroupMenu).not.toHaveBeenCalled();
	});

	it("does nothing itself", () => {
		expect((cutoverCommand.handler as () => unknown)()).toBeUndefined();
	});
});
