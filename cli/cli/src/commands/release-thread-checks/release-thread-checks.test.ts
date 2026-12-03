import { describe, expect, it } from "vitest";

import type { NotificationsLayout, ServerInspection } from "../../plugin/index.js";
import { releaseThreadChecks } from "./release-thread-checks.js";

const layout: NotificationsLayout = { categories: [{ name: "BUILD", channels: [{ name: "releases" }] }] };
const server = (over: Partial<ServerInspection["channels"][number]> = {}): ServerInspection => ({
	categories: ["BUILD"],
	channels: [
		{ name: "releases", category: "BUILD", webhooks: [], botThreads: { post: true, manage: false }, ...over },
	],
	roles: [],
});

describe("releaseThreadChecks", () => {
	it("adds no row when the layout has no releases channel", () => {
		expect(releaseThreadChecks({ layout: {}, found: server() })).toEqual([]);
		expect(releaseThreadChecks({ layout: { categories: [{ name: "B" }] }, found: server() })).toEqual([]);
		expect(
			releaseThreadChecks({
				layout: { categories: [{ name: "B", channels: [{ name: "dev" }] }] },
				found: server(),
			})
		).toEqual([]);
	});

	it("passes when the bot can create threads", () => {
		const [row] = releaseThreadChecks({ layout, found: server() });
		expect(row).toMatchObject({ id: "release-threads", status: "pass" });
	});

	it("fails when the bot cannot create threads, naming the permissions", () => {
		const [row] = releaseThreadChecks({
			layout,
			found: server({ botThreads: { post: false, manage: false } }),
		});
		expect(row?.status).toBe("fail");
		expect(row?.problems.join(" ")).toMatch(/Create Public Threads/);
	});

	it("fails when the channel is missing, the permissions could not be read or were not reported", () => {
		const missing = releaseThreadChecks({ layout, found: { categories: [], channels: [], roles: [] } });
		expect(missing[0]?.problems[0]).toMatch(/missing/);
		const errored = releaseThreadChecks({
			layout,
			found: server({ botThreads: undefined, botThreadsError: "Missing Access" }),
		});
		expect(errored[0]?.problems[0]).toMatch(/Missing Access/);
		const silent = releaseThreadChecks({ layout, found: server({ botThreads: undefined }) });
		expect(silent[0]?.problems[0]).toMatch(/did not report/);
	});

	it("skips when the server could not be read", () => {
		expect(releaseThreadChecks({ layout, found: undefined })[0]).toMatchObject({
			id: "release-threads",
			status: "skip",
		});
	});
});
