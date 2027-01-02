import { describe, expect, it } from "vitest";

import { clientWith } from "../test-helpers.js";

describe("buildUploads", () => {
	it("decodes string and nested upload state and preserves unknown platforms", async () => {
		const rows = [
			{ state: "COMPLETE", platform: "IOS" },
			{ state: { state: "FAILED", errors: [] }, platform: "MAC_OS" },
			{ state: "PROCESSING", platform: "TV_OS" },
			{ state: { state: "AWAITING_UPLOAD" }, platform: "VISION_OS" },
			{ state: "COMPLETE" },
			{ state: { state: 42 }, platform: "UNKNOWN" },
			{},
		].map((attributes, index) => ({
			id: String(index),
			type: "buildUploads",
			attributes: { cfBundleShortVersionString: "1.2.0", cfBundleVersion: "42", ...attributes },
		}));
		const { client, calls } = clientWith([{ body: { data: rows } }, { body: { data: rows[0] } }]);
		const uploads = await client.buildUploads.list("app");
		expect(uploads.map(({ platform, state }) => [platform, state])).toEqual([
			["IOS", "COMPLETE"],
			["MAC_OS", "FAILED"],
			["TV_OS", "PROCESSING"],
			["VISION_OS", "AWAITING_UPLOAD"],
			[undefined, "COMPLETE"],
			[undefined, ""],
			[undefined, ""],
		]);
		expect(await client.buildUploads.get("0")).toEqual(uploads[0]);
		expect(calls[1]?.url).toBe("https://api.appstoreconnect.apple.com/v1/buildUploads/0");
	});

	it("reads more than 1,000 uploads and does not assume a missing platform is iOS", async () => {
		const pages = Array.from({ length: 21 }, (_, page) => ({
			body: {
				data: Array.from({ length: 50 }, (_, index) => ({
					id: String(page * 50 + index),
					type: "buildUploads",
					attributes: { cfBundleVersion: String(page * 50 + index), state: "COMPLETE" },
				})),
				links: {
					next:
						page === 20
							? null
							: `https://api.appstoreconnect.apple.com/v1/apps/app/buildUploads?cursor=${page + 2}`,
				},
			},
		}));
		const { client, calls } = clientWith(pages);
		const uploads = await client.buildUploads.list("app");
		expect(uploads).toHaveLength(1_050);
		expect(uploads.at(-1)).toMatchObject({ buildNumber: "1049", state: "COMPLETE" });
		expect(uploads.at(-1)?.platform).toBeUndefined();
		expect(calls[1]?.url).toBe("https://api.appstoreconnect.apple.com/v1/apps/app/buildUploads?cursor=2");
	});

	it("finds the highest processed build number after more than 20 pages", async () => {
		const pages = Array.from({ length: 21 }, (_, page) => ({
			body: {
				data: [{ id: String(page), attributes: { version: String(page) } }],
				links: {
					next: page === 20 ? null : `https://api.appstoreconnect.apple.com/v1/builds?cursor=${page + 2}`,
				},
			},
		}));
		const { client, calls } = clientWith(pages);
		expect(await client.builds.latestNumber("app", "MAC_OS")).toBe("20");
		expect(calls).toHaveLength(21);
	});
});
