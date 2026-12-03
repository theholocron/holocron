import { describe, expect, it } from "vitest";

import { detectActor } from "./detect-actor.js";

describe("detectActor", () => {
	it.each([
		["CLAUDECODE", "claude"],
		["CODEX_SANDBOX", "codex"],
		["GEMINI_CLI", "gemini"],
	])("names the agent that %s says", (variable, agent) => {
		expect(detectActor({ [variable]: "1" })).toEqual({ actor: "agent", agent });
	});

	it("is an agent called unknown when only the launcher says so", () => {
		expect(detectActor({ HOLOCRON_ENVIRONMENT: "agent" })).toEqual({ actor: "agent", agent: "unknown" });
	});

	it("prefers the name a variable gives over the launcher", () => {
		expect(detectActor({ HOLOCRON_ENVIRONMENT: "agent", CLAUDECODE: "1" })).toEqual({
			actor: "agent",
			agent: "claude",
		});
	});

	it("is a human with none of them, or another environment", () => {
		expect(detectActor({})).toEqual({ actor: "human" });
		expect(detectActor({ HOLOCRON_ENVIRONMENT: "dev", CLAUDECODE: "" })).toEqual({ actor: "human" });
	});

	it("reads the process environment when no source is given", () => {
		expect(detectActor().actor).toMatch(/^(agent|human)$/);
	});
});
