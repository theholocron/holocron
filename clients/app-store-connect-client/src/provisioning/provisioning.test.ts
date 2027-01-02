import { describe, expect, it } from "vitest";

import { clientWith } from "../test-helpers.js";

describe("provisioning", () => {
	it("reads all registered identifier pages and checks the exact match", async () => {
		const { client, calls } = clientWith([
			{
				body: {
					data: [{ id: "other", attributes: { identifier: "com.example.app.other" } }],
					links: { next: "https://api.appstoreconnect.apple.com/v1/bundleIds?cursor=page2" },
				},
			},
			{ body: { data: [{ id: "match", attributes: { identifier: "com.example.app" } }] } },
		]);
		expect(await client.provisioning.hasBundleId("com.example.app")).toBe(true);
		const first = new URL(calls[0]!.url);
		expect(first.pathname).toBe("/v1/bundleIds");
		expect(Object.fromEntries(first.searchParams)).toEqual({
			"filter[identifier]": "com.example.app",
			"fields[bundleIds]": "identifier",
			limit: "200",
		});
		expect(calls[1]!.url).toBe("https://api.appstoreconnect.apple.com/v1/bundleIds?cursor=page2");
		expect(calls.map((call) => call.method)).toEqual(["GET", "GET"]);
	});

	it("requires exactly one match, even when other identifiers or missing attributes are returned", async () => {
		const match = { id: "match", attributes: { identifier: "com.example.app" } };
		for (const data of [
			[],
			[{ id: "other", attributes: { identifier: "com.example.*" } }, { id: "unknown" }],
			[match, { ...match, id: "another" }],
		]) {
			const { client } = clientWith([{ body: { data } }]);
			expect(await client.provisioning.hasBundleId("com.example.app")).toBe(false);
		}
	});

	it("requests only distribution certificate metadata and permits an empty complete list", async () => {
		const { client, calls } = clientWith([
			{
				body: {
					data: [],
					links: { next: "https://api.appstoreconnect.apple.com/v1/certificates?cursor=page2" },
				},
			},
			{ body: { data: [] } },
		]);
		await client.provisioning.readDistributionCertificates();
		const first = new URL(calls[0]!.url);
		expect(first.pathname).toBe("/v1/certificates");
		expect(Object.fromEntries(first.searchParams)).toEqual({
			"filter[certificateType]": "DISTRIBUTION,IOS_DISTRIBUTION,MAC_APP_DISTRIBUTION",
			"fields[certificates]": "certificateType",
			limit: "200",
		});
		expect(calls[1]!.url).toBe("https://api.appstoreconnect.apple.com/v1/certificates?cursor=page2");
		expect(calls.map((call) => call.method)).toEqual(["GET", "GET"]);
	});

	it("propagates errors and refuses incomplete certificate lists", async () => {
		const forbidden = clientWith([{ status: 403, body: {} }]);
		await expect(forbidden.client.provisioning.readDistributionCertificates()).rejects.toMatchObject({
			status: 403,
		});
		const incomplete = clientWith([{ body: { data: [], links: { next: "https://other.test/certificates" } } }]);
		await expect(incomplete.client.provisioning.readDistributionCertificates()).rejects.toMatchObject({
			name: "IncompleteAscListError",
		});
	});
});
