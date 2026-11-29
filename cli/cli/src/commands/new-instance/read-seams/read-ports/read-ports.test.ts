import { describe, expect, it } from "vitest";

import { createReadPorts } from "./read-ports.js";

describe("createReadPorts", () => {
	it("is the real set: every port is a function", () => {
		const ports = createReadPorts();
		expect(Object.keys(ports).sort()).toEqual([
			"applyResolvedConfig",
			"instanceAppRows",
			"instanceSecretsRow",
			"loadConfig",
			"makeLoader",
			"providerTokens",
			"resolveApp",
			"resolveEnvironment",
			"webhookRow",
		]);
		for (const port of Object.values(ports)) expect(typeof port).toBe("function");
	});

	it("names an Environment from the repository's origin remote", async () => {
		const gitExec = async () => "git@github.com:theholocron/holocron.git\n";
		expect(await createReadPorts().resolveEnvironment("preview", "/repo", gitExec)).toBe(
			"theholocron/holocron - preview"
		);
	});

	it("makes a plugin loader over a config, without loading it", () => {
		const loader = createReadPorts().makeLoader({ providers: {} } as never, { repoRoot: "/repo" });
		expect(typeof loader.load).toBe("function");
	});

	it("reads a provider's tokens from the folder of the loaded config", () => {
		const read = createReadPorts().providerTokens({ filepath: "/repo/holocron.config.ts" } as never);
		expect(typeof read).toBe("function");
	});
});
