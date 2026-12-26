import { describe, expect, it } from "vitest";

import { AppleNative, createPlugin, native } from "./index.js";

const BLOCK = { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" };

describe("createPlugin", () => {
	it("offers the native capability and nothing else, with no token and no options", () => {
		const plugin = createPlugin();
		expect(plugin.name).toBe("@theholocron/holocron-plugin-apple");
		expect(Object.keys(plugin.capabilities)).toEqual(["native"]);
		const capability = plugin.capabilities.native();
		expect(capability).toBeInstanceOf(AppleNative);
		expect(capability).toMatchObject({ key: "native", providerName: "apple" });
	});
});

describe("native", () => {
	it("takes the machine from its options, so a test never needs Xcode", async () => {
		const capability = native({ platform: "linux", exists: () => true, cacheRoot: "/cache" });
		const result = await capability.build(
			{ name: "ios", dir: "/repo/ios", repoRoot: "/repo", options: BLOCK },
			{ dryRun: false }
		);
		expect(result.status).toBe("skip");
	});

	it("falls back to the machine it runs on", async () => {
		const result = await native({ platform: "freebsd" }).build(
			{ name: "ios", dir: "/repo/ios", repoRoot: "/repo", options: BLOCK },
			{ dryRun: false }
		);
		expect(result.status).toBe("skip");
		expect(native({ platform: "darwin", cacheRoot: "/cache" })).toBeInstanceOf(AppleNative);
	});
});
