import { describe, expect, it } from "vitest";

import type { NotificationsLayout } from "../../plugin/index.js";
import { webhookHandOffProblem } from "./webhook-handoff-problem.js";

const onChannel = (webhook: unknown): NotificationsLayout => ({
	categories: [{ name: "A", channels: [{ name: "x", webhook } as never] }],
});

describe("webhookHandOffProblem", () => {
	it("accepts true, false, no option, a bare `true` webhook, no webhook and no categories", () => {
		expect(webhookHandOffProblem(onChannel({ handOff: true }))).toBeUndefined();
		expect(webhookHandOffProblem(onChannel({ handOff: false }))).toBeUndefined();
		expect(webhookHandOffProblem(onChannel({ secret: "S" }))).toBeUndefined();
		expect(webhookHandOffProblem(onChannel(true))).toBeUndefined();
		expect(webhookHandOffProblem(onChannel(undefined))).toBeUndefined();
		expect(webhookHandOffProblem({})).toBeUndefined();
		expect(webhookHandOffProblem({ categories: [{ name: "A" }] })).toBeUndefined();
	});

	it("names the channel when handOff is not a boolean", () => {
		expect(webhookHandOffProblem(onChannel({ handOff: "agent" }))).toMatch(/channel `x`.*true or false, not agent/);
	});
});
