import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { validateNotificationsWorkflow } from "./validate-notifications-workflow.js";

const fails = (notifications: unknown): unknown => {
	try {
		validateNotificationsWorkflow(notifications as never);
	} catch (e) {
		return e;
	}
};

describe("validateNotificationsWorkflow (#1579)", () => {
	it("accepts no block, an empty block, a boolean and a list of names", () => {
		expect(fails(undefined)).toBeUndefined();
		expect(fails({})).toBeUndefined();
		expect(fails({ workflow: false })).toBeUndefined();
		expect(fails({ workflow: true, workflows: ["deploy-sentinel", "test:unit"] })).toBeUndefined();
	});

	it("rejects a workflow setting that is not a boolean", () => {
		const err = fails({ workflow: "yes" });
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/notifications\.workflow.*true or false/);
	});

	it("rejects workflows that is not a list", () => {
		const err = fails({ workflows: "deploy" });
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/list of workflow names/);
	});

	it("rejects an empty list", () => {
		const err = fails({ workflows: [] });
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/is empty/);
	});

	it.each([[""], ["two words"], ["tab\tname"], [3]])("rejects the entry %j", (entry) => {
		const err = fails({ workflows: [entry] });
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/must be a workflow name with no space/);
	});
});
