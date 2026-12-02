import { describe, expect, it } from "vitest";

import { commandRunLine } from "./command-run-line.js";

describe("commandRunLine", () => {
	it("says who ran what, with flag names, the exit code, the time and the repository", () => {
		expect(
			commandRunLine({
				command: "sync specs",
				flags: ["dry-run", "y"],
				exitCode: 0,
				durationMs: 1234,
				repo: "theholocron/holocron",
				actor: { actor: "agent", agent: "claude" },
			})
		).toBe("🤖 claude ran sync specs --dry-run -y (exit 0, 1.2s) in theholocron/holocron");
	});

	it("names a human, and leaves the repository out when it is not known", () => {
		expect(
			commandRunLine({ command: "doctor", flags: [], exitCode: 1, durationMs: 40, actor: { actor: "human" } })
		).toBe("🧑 human ran doctor (exit 1, 0.0s)");
	});

	it("calls an agent with no name unknown", () => {
		expect(
			commandRunLine({ command: "doctor", flags: [], exitCode: 0, durationMs: 0, actor: { actor: "agent" } })
		).toMatch(/^🤖 unknown ran/);
	});
});
