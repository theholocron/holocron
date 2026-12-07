import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { resolveEnvironments } from "./resolve-environments.js";

const gitExec = async () => "git@github.com:theholocron/holocron.git";

describe("resolveEnvironments", () => {
	it("returns the explicit name alone, without reading the remote", async () => {
		const exec = vi.fn(gitExec);
		expect(await resolveEnvironments("1password", "Mine", { repoRoot: "/r", gitExec: exec })).toEqual([
			{ name: "Mine", optional: false },
		]);
		expect(exec).not.toHaveBeenCalled();
	});

	it("derives the layer's names and no others", async () => {
		const names = (await resolveEnvironments("1password", undefined, { repoRoot: "/r", env: {}, gitExec })).map(
			(x) => x.name
		);
		expect(names).toEqual(["theholocron/holocron - local", "theholocron/holocron - dev"]);
	});

	it("derives nothing for a provider that does not derive", async () => {
		expect(await resolveEnvironments("doppler", undefined, { repoRoot: "/r", gitExec })).toEqual([]);
	});

	it("derives nothing in the test layer", async () => {
		const env = { HOLOCRON_ENVIRONMENT: "test" };
		expect(await resolveEnvironments("1password", undefined, { repoRoot: "/r", env, gitExec })).toEqual([]);
	});

	it("reads the Environments of the repository HOLOCRON_CREDENTIALS_REPO names, without reading the remote (#3071)", async () => {
		const exec = vi.fn(gitExec);
		const env = { HOLOCRON_CREDENTIALS_REPO: "acme/parent" };
		const names = (await resolveEnvironments("1password", undefined, { repoRoot: "/r", env, gitExec: exec })).map(
			(x) => x.name
		);
		expect(names).toEqual(["acme/parent - local", "acme/parent - dev"]);
		expect(exec).not.toHaveBeenCalled();
	});

	it("refuses a HOLOCRON_CREDENTIALS_REPO that is not owner/repo", async () => {
		const env = { HOLOCRON_CREDENTIALS_REPO: "just-a-name" };
		const err = await resolveEnvironments("1password", undefined, { repoRoot: "/r", env, gitExec }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toMatch(/must be <owner>\/<repo>, not "just-a-name"/);
	});

	it("refuses a malformed HOLOCRON_CREDENTIALS_REPO in the test layer too", async () => {
		const env = { HOLOCRON_ENVIRONMENT: "test", HOLOCRON_CREDENTIALS_REPO: "just-a-name" };
		const err = await resolveEnvironments("1password", undefined, { repoRoot: "/r", env, gitExec }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(ConfigError);
	});

	it("lets an explicit name win over HOLOCRON_CREDENTIALS_REPO", async () => {
		const env = { HOLOCRON_CREDENTIALS_REPO: "acme/parent" };
		expect(await resolveEnvironments("1password", "Mine", { repoRoot: "/r", env, gitExec })).toEqual([
			{ name: "Mine", optional: false },
		]);
	});
});
