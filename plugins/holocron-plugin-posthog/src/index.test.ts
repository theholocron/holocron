import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("returns a plugin with an analytics capability factory", () => {
		const plugin = createPlugin({ cliToken: "phx_test" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-posthog");
		expect(typeof plugin.capabilities.analytics).toBe("function");
	});

	it("capability has correct key and providerName", () => {
		const plugin = createPlugin({ cliToken: "phx_test" });
		const cap = plugin.capabilities.analytics();
		expect(cap.key).toBe("analytics");
		expect(cap.providerName).toBe("posthog");
	});
});

describe("createPlugin — whoami", () => {
	it("reports who the key belongs to and that the expiry is not exposed", async () => {
		const { fetch } = stubFetch([{ body: { email: "me@example.com", organization: { slug: "holo" } } }]);
		const rows = await createPlugin({ cliToken: "phx_test", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "posthog:whoami:identity")).toMatchObject({ status: "ok" });
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "posthog:whoami:token", status: "fail" });
	});
});
