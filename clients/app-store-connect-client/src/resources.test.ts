import { describe, expect, it } from "vitest";

import { compareBuildNumbers } from "./builds/builds.js";
import { clientWith } from "./test-helpers.js";

const path = (url: string) => decodeURIComponent(url.replace("https://api.appstoreconnect.apple.com", ""));

describe("apps", () => {
	it("finds the app made for a bundle ID, asking Apple to filter by the whole ID", async () => {
		const { client, calls } = clientWith([
			{
				body: {
					data: [{ id: "100", type: "apps", attributes: { name: "Example", bundleId: "com.example.app" } }],
				},
			},
		]);
		expect(await client.apps.findByBundleId("com.example.app")).toEqual({
			id: "100",
			name: "Example",
			bundleId: "com.example.app",
		});
		expect(path(calls[0]!.url)).toBe("/v1/apps?filter[bundleId]=com.example.app&limit=5");
	});

	it("finds none when the team has no such app, or Apple answers with another one", async () => {
		expect(
			await clientWith([{ body: { data: [] } }]).client.apps.findByBundleId("com.example.app")
		).toBeUndefined();
		const other = clientWith([
			{
				body: {
					data: [{ id: "1", type: "apps", attributes: { name: "Other", bundleId: "com.example.app.other" } }],
				},
			},
		]);
		expect(await other.client.apps.findByBundleId("com.example.app")).toBeUndefined();
		expect(await clientWith([{ body: {} }]).client.apps.findByBundleId("x")).toBeUndefined();
	});

	it("fills a missing name with an empty one", async () => {
		const { client } = clientWith([
			{ body: { data: [{ id: "1", type: "apps", attributes: { bundleId: "a.b" } }] } },
		]);
		expect(await client.apps.findByBundleId("a.b")).toEqual({ id: "1", name: "", bundleId: "a.b" });
	});
});

describe("builds", () => {
	const build = (id: string, version: string, over: Record<string, unknown> = {}) => ({
		id,
		type: "builds",
		attributes: {
			version,
			processingState: "VALID",
			uploadedDate: "2026-01-01T00:00:00Z",
			expired: false,
			...over,
		},
	});

	it("lists an app's builds newest first, for a platform when one is given", async () => {
		const { client, calls } = clientWith([{ body: { data: [build("b2", "12"), build("b1", "9")] } }]);
		const list = await client.builds.list("100", "IOS");
		expect(list.map((b) => [b.id, b.version, b.processingState, b.expired])).toEqual([
			["b2", "12", "VALID", false],
			["b1", "9", "VALID", false],
		]);
		expect(list[0]?.uploadedDate).toBe("2026-01-01T00:00:00Z");
		expect(path(calls[0]!.url)).toBe(
			"/v1/builds?filter[app]=100&sort=-uploadedDate&limit=50&filter[preReleaseVersion.platform]=IOS"
		);
	});

	it("asks for no platform filter when none is given, and fills what Apple leaves out", async () => {
		const { client, calls } = clientWith([{ body: { data: [{ id: "b1", type: "builds" }] } }]);
		expect(await client.builds.list("100")).toEqual([
			{ id: "b1", version: "", processingState: "PROCESSING", expired: false },
		]);
		expect(calls[0]!.url).not.toContain("preReleaseVersion");
	});

	it("names the highest build number, comparing numbers and not text", async () => {
		const { client } = clientWith([{ body: { data: [build("a", "9"), build("b", "10"), build("c", "2")] } }]);
		expect(await client.builds.latestNumber("100")).toBe("10");
		const none = clientWith([{ body: { data: [] } }]);
		expect(await none.client.builds.latestNumber("100")).toBeUndefined();
		const blank = clientWith([{ body: { data: [{ id: "x", type: "builds", attributes: {} }] } }]);
		expect(await blank.client.builds.latestNumber("100")).toBeUndefined();
	});

	it("reads one build for its processing state", async () => {
		const { client, calls } = clientWith([
			{ body: { data: build("b/1", "5", { processingState: "PROCESSING" }) } },
		]);
		expect(await client.builds.get("b/1")).toMatchObject({
			id: "b/1",
			version: "5",
			processingState: "PROCESSING",
		});
		expect(calls[0]!.url).toContain("/v1/builds/b%2F1");
	});
});

describe("compareBuildNumbers", () => {
	it("orders dotted numbers by their parts", () => {
		expect(compareBuildNumbers("10", "9")).toBeGreaterThan(0);
		expect(compareBuildNumbers("1.2.10", "1.2.9")).toBeGreaterThan(0);
		expect(compareBuildNumbers("1.2", "1.2.0")).toBe(0);
		expect(compareBuildNumbers("1", "1.1")).toBeLessThan(0);
		expect(compareBuildNumbers("abc", "1")).toBeLessThan(0);
	});
});

describe("betaGroups", () => {
	it("lists the groups of an app, with whether each is internal", async () => {
		const { client, calls } = clientWith([
			{
				body: {
					data: [
						{ id: "g1", type: "betaGroups", attributes: { name: "Team", isInternalGroup: true } },
						{ id: "g2", type: "betaGroups", attributes: { name: "Friends" } },
					],
				},
			},
		]);
		expect(await client.betaGroups.list("100")).toEqual([
			{ id: "g1", name: "Team", isInternal: true },
			{ id: "g2", name: "Friends", isInternal: false },
		]);
		expect(path(calls[0]!.url)).toBe("/v1/apps/100/betaGroups?limit=50");
	});

	it("adds a build to a group, as Apple's relationship call wants it", async () => {
		const { client, calls } = clientWith([{ status: 204 }]);
		await client.betaGroups.addBuild("g1", "b1");
		expect(calls[0]).toMatchObject({
			method: "POST",
			body: { data: [{ type: "builds", id: "b1" }] },
		});
		expect(calls[0]!.url).toContain("/v1/betaGroups/g1/relationships/builds");
	});
});

describe("appStoreVersions", () => {
	const version = (id: string, platform: string, state: string, versionString = "1.0.0") => ({
		id,
		type: "appStoreVersions",
		attributes: { versionString, platform, appStoreState: state },
	});

	it("finds the version being prepared for a platform, and none when there is none", async () => {
		const { client, calls } = clientWith([
			{ body: { data: [version("v1", "IOS", "PREPARE_FOR_SUBMISSION", "1.2.0")] } },
			{ body: { data: [] } },
		]);
		expect(await client.appStoreVersions.findDraft("100", "IOS")).toEqual({
			id: "v1",
			versionString: "1.2.0",
			platform: "IOS",
			state: "PREPARE_FOR_SUBMISSION",
		});
		expect(path(calls[0]!.url)).toBe(
			"/v1/apps/100/appStoreVersions?limit=50&filter[platform]=IOS&filter[appStoreState]=PREPARE_FOR_SUBMISSION"
		);
		expect(await client.appStoreVersions.findDraft("100", "MAC_OS")).toBeUndefined();
	});

	it("names the platforms an app has a version for, each once", async () => {
		const { client } = clientWith([
			{
				body: {
					data: [
						version("1", "IOS", "READY_FOR_SALE"),
						version("2", "IOS", "PREPARE_FOR_SUBMISSION"),
						version("3", "VISION_OS", "READY_FOR_SALE"),
					],
				},
			},
		]);
		expect(await client.appStoreVersions.platforms("100")).toEqual(["IOS", "VISION_OS"]);
	});

	it("makes a version for an app and a platform", async () => {
		const { client, calls } = clientWith([
			{ body: { data: version("v9", "IOS", "PREPARE_FOR_SUBMISSION", "2.0.0") } },
		]);
		expect(await client.appStoreVersions.createDraft("100", "IOS", "2.0.0")).toMatchObject({
			id: "v9",
			versionString: "2.0.0",
		});
		expect(calls[0]).toMatchObject({
			method: "POST",
			body: {
				data: {
					type: "appStoreVersions",
					attributes: { platform: "IOS", versionString: "2.0.0" },
					relationships: { app: { data: { type: "apps", id: "100" } } },
				},
			},
		});
	});

	it("attaches a build to a version, and submits nothing", async () => {
		const { client, calls } = clientWith([{ status: 204 }]);
		await client.appStoreVersions.attachBuild("v1", "b1");
		expect(calls[0]).toMatchObject({ method: "PATCH", body: { data: { type: "builds", id: "b1" } } });
		expect(calls[0]!.url).toContain("/v1/appStoreVersions/v1/relationships/build");
		expect(calls).toHaveLength(1);
	});

	it("fills what Apple leaves out", async () => {
		const { client } = clientWith([{ body: { data: [{ id: "v", type: "appStoreVersions" }] } }]);
		expect(await client.appStoreVersions.findDraft("100", "IOS")).toEqual({
			id: "v",
			versionString: "",
			platform: "IOS",
			state: "",
		});
	});
});

describe("buildUploads", () => {
	const upload = (id: string, state: string) => ({
		id,
		type: "buildUploads",
		attributes: { cfBundleShortVersionString: "1.2.0", cfBundleVersion: "42", platform: "IOS", state: { state } },
	});

	it("lists the uploads of an app and reads one", async () => {
		const { client, calls } = clientWith([
			{ body: { data: [upload("u1", "PROCESSING")] } },
			{ body: { data: upload("u/2", "COMPLETE") } },
		]);
		expect(await client.buildUploads.list("100")).toEqual([
			{ id: "u1", version: "1.2.0", buildNumber: "42", platform: "IOS", state: "PROCESSING" },
		]);
		expect(path(calls[0]!.url)).toBe("/v1/apps/100/buildUploads?limit=50");
		expect(await client.buildUploads.get("u/2")).toMatchObject({ id: "u/2", state: "COMPLETE" });
		expect(calls[1]!.url).toContain("/v1/buildUploads/u%2F2");
	});

	it("preserves unknown upload platform rather than assuming iOS", async () => {
		const { client } = clientWith([{ body: { data: [{ id: "u", type: "buildUploads" }] } }]);
		const uploads = await client.buildUploads.list("100");
		expect(uploads).toEqual([{ id: "u", version: "", buildNumber: "", state: "" }]);
		expect(uploads[0]).not.toHaveProperty("platform");
	});
});

describe("what Apple leaves out of a list, and how errors without a body read", () => {
	it("fills a group's missing name and flag", async () => {
		const { client } = clientWith([{ body: { data: [{ id: "g", type: "betaGroups" }] } }]);
		expect(await client.betaGroups.list("100")).toEqual([{ id: "g", name: "", isInternal: false }]);
	});

	it("compares build numbers when the left one is the longer", () => {
		expect(compareBuildNumbers("1.2.1", "1.2")).toBeGreaterThan(0);
		expect(compareBuildNumbers("2", "1.9")).toBeGreaterThan(0);
	});

	it("leaves an error with no body as it is", async () => {
		const { client } = clientWith([{ status: 500, text: "" }]);
		const error = (await client.builds.get("b1").catch((e: unknown) => e)) as Error;
		expect(error.message).toContain("→ 500");
		expect(error.message).not.toContain(": ");
	});
});
