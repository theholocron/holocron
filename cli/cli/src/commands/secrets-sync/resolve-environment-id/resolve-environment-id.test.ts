import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { resolveEnvironmentId } from "./resolve-environment-id.js";

const gitExec = async () => "git@github.com:theholocron/holocron.git\n";

describe("resolveEnvironmentId", () => {
	it.each(["local", "dev", "ci", "prod"])(
		"turns the layer word %s into the repository's Environment",
		async (word) => {
			expect(await resolveEnvironmentId(word, { repoRoot: "/r", gitExec })).toBe(
				`theholocron/holocron - ${word}`
			);
		}
	);

	it("turns the agent layer word into the CLI's own Environment, from whichever repository it is asked in (holocron#3163)", async () => {
		const inComponents = async () => "https://github.com/theholocron/components.git\n";
		expect(await resolveEnvironmentId("agent", { repoRoot: "/r", gitExec: inComponents })).toBe(
			"theholocron/holocron - agent"
		);
		expect(await resolveEnvironmentId("agent", { repoRoot: "/r", gitExec })).toBe("theholocron/holocron - agent");
		// the layers of the same repository are still its own
		expect(await resolveEnvironmentId("ci", { repoRoot: "/r", gitExec: inComponents })).toBe(
			"theholocron/components - ci"
		);
	});

	it("leaves a literal Environment name as it is, without reading the remote", async () => {
		const exec = vi.fn(gitExec);
		expect(await resolveEnvironmentId("Sentinel", { repoRoot: "/r", gitExec: exec })).toBe("Sentinel");
		expect(await resolveEnvironmentId("Prod", { repoRoot: "/r", gitExec: exec })).toBe("Prod");
		expect(exec).not.toHaveBeenCalled();
	});

	it("is a ConfigError naming the environment option when a layer word has no remote to come from", async () => {
		const err = await resolveEnvironmentId("prod", { repoRoot: "/r", gitExec: async () => "" }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toMatch(/`environment` option/);
	});
});
