import { describe, expect, it } from "vitest";

import { agentChildEnv } from "./agent-child-env.js";

const BASE = { PATH: "/usr/bin", HOME: "/home/me", LANG: "en_US.UTF-8", UNSET: undefined };

describe("agentChildEnv", () => {
	it("starts from this machine's environment and adds the Environment's variables", () => {
		const { env, given, skipped } = agentChildEnv(BASE, [
			{ name: "HOLOCRON_READ_TOKEN", value: "read-1" },
			{ name: "HOLOCRON_AXIOM_TOKEN", value: "axiom-1" },
		]);
		expect(env).toMatchObject({
			PATH: "/usr/bin",
			HOME: "/home/me",
			LANG: "en_US.UTF-8",
			HOLOCRON_READ_TOKEN: "read-1",
			HOLOCRON_AXIOM_TOKEN: "axiom-1",
		});
		expect(given).toEqual(["HOLOCRON_READ_TOKEN", "HOLOCRON_AXIOM_TOKEN"]);
		expect(skipped).toEqual([]);
		expect("UNSET" in env).toBe(false);
	});

	it("sets HOLOCRON_ENVIRONMENT=agent, and the bare ENVIRONMENT the same, over whatever the machine said", () => {
		const { env } = agentChildEnv({ ...BASE, HOLOCRON_ENVIRONMENT: "production", ENVIRONMENT: "production" }, []);
		expect(env["HOLOCRON_ENVIRONMENT"]).toBe("agent");
		expect(env["ENVIRONMENT"]).toBe("agent");
	});

	it("never passes a 1Password name or the token file's path on, so the agent cannot sign in", () => {
		const { env } = agentChildEnv(
			{
				...BASE,
				OP_SERVICE_ACCOUNT_TOKEN: "ops_secret",
				OP_CONNECT_TOKEN: "connect",
				OP_SESSION_acme: "session",
				HOLOCRON_AGENT_TOKEN_FILE: "/x/agent.token",
			},
			[]
		);
		expect(Object.keys(env).filter((name) => name.startsWith("OP_"))).toEqual([]);
		expect(env["HOLOCRON_AGENT_TOKEN_FILE"]).toBeUndefined();
	});

	it("leaves out, by name and reason, what could change what runs, a 1Password name, a blank slot and a bad name", () => {
		const { env, given, skipped } = agentChildEnv(BASE, [
			{ name: "PATH", value: "/evil" },
			{ name: "NODE_OPTIONS", value: "--require x" },
			{ name: "DYLD_INSERT_LIBRARIES", value: "x" },
			{ name: "HOLOCRON_ENVIRONMENT", value: "production" },
			{ name: "OP_SERVICE_ACCOUNT_TOKEN", value: "ops_other" },
			{ name: "HOLOCRON_ISSUES_TOKEN", value: "" },
			{ name: "has space", value: "x" },
			{ name: "OK_TOKEN", value: "ok" },
		]);
		expect(given).toEqual(["OK_TOKEN"]);
		expect(env["PATH"]).toBe("/usr/bin");
		expect(env["NODE_OPTIONS"]).toBeUndefined();
		expect(env["OP_SERVICE_ACCOUNT_TOKEN"]).toBeUndefined();
		expect(env["HOLOCRON_ENVIRONMENT"]).toBe("agent");
		expect(skipped.map((s) => s.name)).toEqual([
			"PATH",
			"NODE_OPTIONS",
			"DYLD_INSERT_LIBRARIES",
			"HOLOCRON_ENVIRONMENT",
			"OP_SERVICE_ACCOUNT_TOKEN",
			"HOLOCRON_ISSUES_TOKEN",
			"has space",
		]);
		expect(skipped.find((s) => s.name === "HOLOCRON_ISSUES_TOKEN")?.reason).toMatch(/blank/);
		expect(skipped.find((s) => s.name === "OP_SERVICE_ACCOUNT_TOKEN")?.reason).toMatch(/1Password/);
		expect(skipped.find((s) => s.name === "has space")?.reason).toMatch(/not a name/);
		expect(skipped.find((s) => s.name === "PATH")?.reason).toMatch(/decides what runs/);
	});

	it("names no value in what it skips", () => {
		const { skipped } = agentChildEnv(BASE, [{ name: "PATH", value: "super-secret-value" }]);
		expect(JSON.stringify(skipped)).not.toContain("super-secret-value");
	});
});
