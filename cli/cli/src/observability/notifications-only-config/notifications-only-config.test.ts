import { describe, expect, it } from "vitest";

import type { ResolvedHolocronConfig } from "../../config/index.js";
import { notificationsOnlyConfig } from "./notifications-only-config.js";

const config = (providers: Record<string, unknown>) =>
	({ name: "x", org: "o", providers }) as unknown as ResolvedHolocronConfig;

describe("notificationsOnlyConfig", () => {
	it("keeps the notifications and credentials providers and drops the rest, leaving the config alone", () => {
		const notifications = ["discord", {}];
		const credentials = ["1password", {}];
		const out = notificationsOnlyConfig(
			config({ notifications, credentials, source: ["github", {}], vault: ["1password", {}] })
		);
		expect(out.providers).toEqual({ notifications, credentials });
		expect(out.name).toBe("x");
		expect(out.org).toBe("o");
	});

	it("leaves out a kept provider the config does not have", () => {
		expect(notificationsOnlyConfig(config({ source: ["github", {}] })).providers).toEqual({});
		expect(notificationsOnlyConfig(config({ notifications: ["discord", {}] })).providers).toEqual({
			notifications: ["discord", {}],
		});
	});
});
