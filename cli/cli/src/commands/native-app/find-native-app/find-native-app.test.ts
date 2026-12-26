import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../../config/index.js";
import { findNativeApp, nativeApps, nativeProviderName } from "./find-native-app.js";

type Raw = Parameters<typeof resolveConfig>[0];

const config = (over: Record<string, unknown> = {}) =>
	resolveConfig({
		name: "demo",
		org: "acme",
		providers: { native: "apple" },
		apps: [
			{ name: "ios", path: "apps/ios", kind: "apple", apple: { scheme: "Example" } },
			{ name: "web", path: "apps/web", kind: "next" },
			{ name: "bare", path: "apps/bare", kind: "apple" },
		],
		...over,
	} as Raw);

describe("findNativeApp", () => {
	it("finds an app of the provider's kind, with its folder and its own block", () => {
		const match = findNativeApp(config(), "ios", "/repo");
		expect(match).toEqual({
			provider: "apple",
			app: { name: "ios", dir: "/repo/apps/ios", repoRoot: "/repo", options: { scheme: "Example" } },
		});
	});

	it("hands over an empty block for an app that declares none", () => {
		expect(findNativeApp(config(), "bare", "/repo")?.app.options).toEqual({});
	});

	it("leaves an app of another kind, an unknown name and no name alone", () => {
		expect(findNativeApp(config(), "web", "/repo")).toBeUndefined();
		expect(findNativeApp(config(), "missing", "/repo")).toBeUndefined();
		expect(findNativeApp(config(), undefined, "/repo")).toBeUndefined();
	});

	it("finds nothing when the repository has no native provider", () => {
		expect(findNativeApp(config({ providers: {} }), "ios", "/repo")).toBeUndefined();
	});

	it("treats a block that is not an object as no block", () => {
		const odd = config({ apps: [{ name: "ios", path: "apps/ios", kind: "apple", apple: undefined }] });
		expect(findNativeApp(odd, "ios", "/repo")?.app.options).toEqual({});
	});
});

describe("a native entry that lists several providers", () => {
	const many = (tuples: { provider: string }[]) =>
		({
			apps: [{ name: "ios", path: "apps/ios", kind: "apple" }],
			providers: { native: { cardinality: "many", tuples } },
		}) as unknown as Parameters<typeof findNativeApp>[0];

	it("uses the first provider, and finds nothing when it lists none", () => {
		expect(findNativeApp(many([{ provider: "apple" }]), "ios", "/repo")?.provider).toBe("apple");
		expect(findNativeApp(many([]), "ios", "/repo")).toBeUndefined();
	});
});

describe("nativeProviderName and nativeApps", () => {
	it("names the provider and lists the apps of its kind, with their folders and blocks", () => {
		expect(nativeProviderName(config())).toBe("apple");
		expect(nativeApps(config(), "/repo")).toEqual([
			{ name: "ios", dir: "/repo/apps/ios", repoRoot: "/repo", options: { scheme: "Example" } },
			{ name: "bare", dir: "/repo/apps/bare", repoRoot: "/repo", options: {} },
		]);
	});

	it("has no provider and no apps without a native provider", () => {
		expect(nativeProviderName(config({ providers: {} }))).toBeUndefined();
		expect(nativeApps(config({ providers: {} }), "/repo")).toEqual([]);
	});
});
