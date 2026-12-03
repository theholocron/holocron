import { describe, expect, it, vi } from "vitest";

import { BASE_REQUIREMENTS_TTL_MS, readBaseRequirements } from "./read-base-requirements.js";
import type { ReadBaseRequirementsInput } from "./read-base-requirements.type.js";

const CLIENT = { git: {} } as ReadBaseRequirementsInput["client"];
const DCO = "validate:dco / Run Developer Certificate of Origin";
const valid = (config: Record<string, unknown>) => ({
	status: "valid" as const,
	filepath: "holocron.config.ts",
	config: { tasks: [], ...config } as never,
});

describe("readBaseRequirements", () => {
	it("reads the poster and the config's own list at the base branch", async () => {
		const validateConfig = vi.fn(async () =>
			valid({ ci: { aggregate: "none" }, extraRequiredChecks: ["codecov/patch"] })
		);
		const out = await readBaseRequirements({
			client: CLIENT,
			repo: "acme/demo",
			baseRef: "alpha",
			cache: new Map(),
			validateConfig,
		});
		expect(out).toEqual({
			ok: true,
			poster: "none",
			required: { expected: ["validate:dco"], statuses: ["codecov/patch"] },
		});
		expect(validateConfig).toHaveBeenCalledWith({ client: CLIENT, repo: "acme/demo", ref: "alpha" });
	});

	it("is actions when the config declares no aggregate, and keeps the DCO check in the list", async () => {
		const out = await readBaseRequirements({
			client: CLIENT,
			repo: "acme/demo",
			baseRef: "alpha",
			cache: new Map(),
			validateConfig: async () => valid({}),
		});
		expect(out).toEqual({ ok: true, poster: "actions", required: { expected: ["validate:dco"], statuses: [] } });
		expect(DCO).toContain("validate:dco");
	});

	it("is the reason, not a throw, for a branch with no usable config, and does not cache it", async () => {
		const validateConfig = vi.fn(async () => ({ status: "no-config" as const }));
		const cache = new Map();
		const input = { client: CLIENT, repo: "acme/demo", baseRef: "alpha", cache, validateConfig };
		expect(await readBaseRequirements(input)).toEqual({
			ok: false,
			reason: "acme/demo@alpha has no usable holocron config (no-config)",
		});
		await readBaseRequirements(input);
		expect(validateConfig).toHaveBeenCalledTimes(2);
	});

	it("reads each base branch once while the cache is fresh, and again after it expires", async () => {
		const validateConfig = vi.fn(async () => valid({ ci: { aggregate: "none" } }));
		const input = { client: CLIENT, repo: "acme/demo", baseRef: "alpha", cache: new Map(), validateConfig };
		await readBaseRequirements({ ...input, now: 1000 });
		await readBaseRequirements({ ...input, now: 1000 + BASE_REQUIREMENTS_TTL_MS - 1 });
		expect(validateConfig).toHaveBeenCalledTimes(1);
		await readBaseRequirements({ ...input, now: 1000 + BASE_REQUIREMENTS_TTL_MS });
		expect(validateConfig).toHaveBeenCalledTimes(2);
		await readBaseRequirements({ ...input, baseRef: "main", now: 1000 });
		expect(validateConfig).toHaveBeenCalledTimes(3);
	});

	it("uses the process cache and Date.now when given neither", async () => {
		const validateConfig = vi.fn(async () => valid({}));
		const input = { client: CLIENT, repo: "acme/process-cache", baseRef: "alpha", validateConfig };
		await readBaseRequirements(input);
		await readBaseRequirements(input);
		expect(validateConfig).toHaveBeenCalledTimes(1);
	});
});
