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
		expect([...first.searchParams]).toEqual([
			["filter[identifier]", "com.example.app"],
			["fields[bundleIds]", "identifier"],
			["limit", "200"],
		]);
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
		expect([...first.searchParams]).toEqual([
			["filter[certificateType]", "DISTRIBUTION,IOS_DISTRIBUTION,MAC_APP_DISTRIBUTION"],
			["fields[certificates]", "certificateType"],
			["limit", "200"],
		]);
		expect(calls[1]!.url).toBe("https://api.appstoreconnect.apple.com/v1/certificates?cursor=page2");
		expect(calls.map((call) => call.method)).toEqual(["GET", "GET"]);
	});

	it("accepts all listed distribution types without requesting certificate contents", async () => {
		const { client } = clientWith([
			{
				body: {
					data: ["DISTRIBUTION", "IOS_DISTRIBUTION", "MAC_APP_DISTRIBUTION"].map(
						(certificateType, index) => ({
							id: String(index),
							attributes: { certificateType },
						})
					),
				},
			},
		]);
		await expect(client.provisioning.readDistributionCertificates()).resolves.toBeUndefined();
	});

	it("refuses missing lists or certificate types anywhere in the response without repeating metadata", async () => {
		const valid = { id: "good", attributes: { certificateType: "DISTRIBUTION" } };
		for (const body of [
			{},
			{ data: null },
			{ data: [null] },
			{ data: [{ id: "missing" }] },
			{ data: [{ id: "missing", attributes: {} }] },
			{ data: [{ attributes: { certificateType: 123 } }] },
			{ data: [{ attributes: { certificateType: "" } }] },
			{ data: [{ attributes: { certificateType: "SECRET_RESPONSE" } }] },
		]) {
			const { client } = clientWith([
				{
					body: {
						data: [valid],
						links: { next: "https://api.appstoreconnect.apple.com/v1/certificates?cursor=2" },
					},
				},
				{ body },
			]);
			await expect(client.provisioning.readDistributionCertificates()).rejects.toMatchObject({
				name: "IncompleteAscListError",
				message: expect.not.stringContaining("SECRET_RESPONSE"),
			});
		}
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
