import { describe, expect, it } from "vitest";

import type { ResolvedHolocronConfig } from "../../../config/index.js";
import { credentialsOnlyConfig } from "./credentials-only-config.js";

const config = (providers: Record<string, unknown>): ResolvedHolocronConfig =>
	({ name: "x", providers }) as unknown as ResolvedHolocronConfig;

describe("credentialsOnlyConfig", () => {
	it("keeps the credentials providers and drops the others", () => {
		const out = credentialsOnlyConfig(
			config({ credentials: ["1password"], source: "github", notifications: "discord" })
		);
		expect(out.providers).toEqual({ credentials: ["1password"] });
		expect(out.name).toBe("x");
	});

	it("leaves no providers when none are credentials", () => {
		expect(credentialsOnlyConfig(config({ source: "github" })).providers).toEqual({});
	});
});
