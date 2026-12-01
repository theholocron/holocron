import { describe, expect, it, vi } from "vitest";

const validateConfig = vi.hoisted(() => vi.fn());
vi.mock("../../../utils/validate-config/index.js", () => ({ validateConfig }));

import { readBaseRequirements } from "./read-base-requirements.js";

describe("readBaseRequirements with the default config reader", () => {
	it("reads the config through validateConfig at the base branch", async () => {
		validateConfig.mockResolvedValue({
			status: "valid",
			filepath: "holocron.config.ts",
			config: { tasks: [], ci: { aggregate: "none" } },
		});
		const client = { git: {} } as never;
		const out = await readBaseRequirements({
			client,
			repo: "acme/default-reader",
			baseRef: "alpha",
			cache: new Map(),
		});
		expect(out).toMatchObject({ ok: true, poster: "none" });
		expect(validateConfig).toHaveBeenCalledWith({ client, repo: "acme/default-reader", ref: "alpha" });
	});
});
