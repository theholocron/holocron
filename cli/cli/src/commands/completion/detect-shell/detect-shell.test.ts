import { describe, expect, it } from "vitest";

import { detectShell } from "./detect-shell.js";

describe("detectShell", () => {
	it("reads the shell's name from the path in $SHELL", () => {
		expect(detectShell("/bin/zsh")).toBe("zsh");
		expect(detectShell("/opt/homebrew/bin/bash")).toBe("bash");
	});

	it("is undefined when unset or not supported", () => {
		expect(detectShell(undefined)).toBeUndefined();
		expect(detectShell("/usr/bin/fish")).toBeUndefined();
	});
});
