import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { instanceInputs } from "./instance-inputs.js";

const APP = ["SENTINEL_GITHUB_APP_ID", "SENTINEL_GITHUB_APP_PRIVATE_KEY", "SENTINEL_WEBHOOK_SECRET"];

// The preview instance's filter in apps/sentinel/holocron.config.ts: the `SENTINEL_` prefix and five named keys.
const FILTER = {
	prefixes: ["SENTINEL_"],
	keys: [
		"CRON_SECRET",
		"HOLOCRON_AXIOM_ORG",
		"HOLOCRON_DISCORD_BOT_TOKEN",
		"HOLOCRON_ENVIRONMENT",
		"HOLOCRON_USER_SYNC_TOKEN",
	],
};

function refusal(run: () => unknown): ConfigError {
	const err = (() => {
		try {
			run();
		} catch (error) {
			return error;
		}
	})();
	expect(err).toBeInstanceOf(ConfigError);
	return err as ConfigError;
}

describe("instanceInputs", () => {
	it("gives every name of Sentinel's preview instance one source, and leaves only the tokens to a person", () => {
		expect(
			instanceInputs({
				app: "sentinel",
				declaration: {
					generate: ["CRON_SECRET"],
					values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_DEFAULT_BRANCH: "alpha" },
					copy: ["HOLOCRON_AXIOM_ORG", "SENTINEL_REPO"],
				},
				filter: FILTER,
				appNames: APP,
			})
		).toEqual([
			{ name: "CRON_SECRET", source: "generate" },
			{ name: "HOLOCRON_ENVIRONMENT", source: "value", value: "preview" },
			{ name: "SENTINEL_DEFAULT_BRANCH", source: "value", value: "alpha" },
			{ name: "HOLOCRON_AXIOM_ORG", source: "copy" },
			{ name: "SENTINEL_REPO", source: "copy" },
			{ name: "SENTINEL_GITHUB_APP_ID", source: "app" },
			{ name: "SENTINEL_GITHUB_APP_PRIVATE_KEY", source: "app" },
			{ name: "SENTINEL_WEBHOOK_SECRET", source: "app" },
			{ name: "HOLOCRON_DISCORD_BOT_TOKEN", source: "person" },
			{ name: "HOLOCRON_USER_SYNC_TOKEN", source: "person" },
		]);
	});

	it("makes every filter key a person's when the declaration sources none", () => {
		const inputs = instanceInputs({
			app: "sentinel",
			declaration: { generate: [], values: {}, copy: [] },
			filter: { prefixes: [], keys: ["A", "B"] },
			appNames: [],
		});
		expect(inputs).toEqual([
			{ name: "A", source: "person" },
			{ name: "B", source: "person" },
		]);
	});

	it("is empty for an instance that takes nothing", () => {
		expect(
			instanceInputs({
				app: "sentinel",
				declaration: { generate: [], values: {}, copy: [] },
				filter: { prefixes: [], keys: [] },
				appNames: [],
			})
		).toEqual([]);
	});

	it("refuses a name two lists claim, naming both sources", () => {
		const err = refusal(() =>
			instanceInputs({
				app: "sentinel",
				declaration: { generate: ["CRON_SECRET"], values: {}, copy: ["CRON_SECRET"] },
				filter: FILTER,
				appNames: APP,
			})
		);
		expect(err.message).toMatch(/CRON_SECRET is sourced twice, as generate and as copy/);
	});

	it("refuses a name an App credential repeats", () => {
		const err = refusal(() =>
			instanceInputs({
				app: "sentinel",
				declaration: { generate: [], values: { SENTINEL_WEBHOOK_SECRET: "x" }, copy: [] },
				filter: FILTER,
				appNames: APP,
			})
		);
		expect(err.message).toMatch(/SENTINEL_WEBHOOK_SECRET is sourced twice, as value and as app/);
	});

	it("refuses a sourced name the deploy filter would not send, since it would be made and never deployed", () => {
		const err = refusal(() =>
			instanceInputs({
				app: "sentinel",
				declaration: { generate: [], values: { NOT_SENT: "1" }, copy: [] },
				filter: FILTER,
				appNames: APP,
			})
		);
		expect(err.message).toMatch(
			/NOT_SENT is sourced \(value\) but the layer's .repo.secrets.deploy. entry would not send it/
		);
	});

	it("accepts a sourced name the filter lists by key or by prefix", () => {
		const inputs = instanceInputs({
			app: "sentinel",
			declaration: { generate: [], values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_REPO: "o/r" }, copy: [] },
			filter: FILTER,
			appNames: [],
		});
		expect(inputs.map((input) => input.name)).toEqual([
			"HOLOCRON_ENVIRONMENT",
			"SENTINEL_REPO",
			"CRON_SECRET",
			"HOLOCRON_AXIOM_ORG",
			"HOLOCRON_DISCORD_BOT_TOKEN",
			"HOLOCRON_USER_SYNC_TOKEN",
		]);
	});
});
