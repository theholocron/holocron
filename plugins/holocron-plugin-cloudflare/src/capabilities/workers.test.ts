import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { cfOk } from "../helpers.js";
import { createCloudflareClient } from "../rest.js";
import { CloudflareWorkers } from "./workers.js";

const BASE = "https://cf.test/client/v4";
const ACCOUNT = "acct-123";
const ZONE_ID = "zone-abc";
const HOSTNAME = "wiki.example.com";
const SCRIPT_NAME = "wiki-example-com-proxy";
const PATTERN = `${HOSTNAME}/*`;

const PROXY_CONFIG = {
	target: "https://app.buildwithfern.com",
	headers: { "X-Fern-Host": HOSTNAME },
};

const zone = { id: ZONE_ID, name: "example.com", status: "active" };
const route = { id: "route-1", pattern: PATTERN, script: SCRIPT_NAME };

function makeWorkers(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createCloudflareClient({ token: "cf-tok", baseUrl: BASE, fetch, retryDelayMs: 0 });
	return { workers: new CloudflareWorkers(() => client, ACCOUNT), calls };
}

describe("CloudflareWorkers.upsertProxy — creates route when none exists", () => {
	it("deploys script then creates a new route", async () => {
		// putScript (200), zones.list (resolves zone), listRoutes (empty), createRoute
		const { workers, calls } = makeWorkers([{ status: 200 }, cfOk([zone]), cfOk([]), cfOk(route)]);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);

		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/${SCRIPT_NAME}`);
		expect(calls[0]?.body).toBeInstanceOf(FormData);

		expect(calls[2]?.method).toBe("GET");
		expect(calls[2]?.url).toContain(`/zones/${ZONE_ID}/workers/routes`);

		expect(calls[3]?.method).toBe("POST");
		expect(calls[3]?.body).toEqual({ pattern: PATTERN, script: SCRIPT_NAME });
	});
});

describe("CloudflareWorkers.upsertProxy — updates existing route when script differs", () => {
	it("deploys script then PUTs the route with the new script name", async () => {
		const staleRoute = { id: "route-1", pattern: PATTERN, script: "old-script" };
		const { workers, calls } = makeWorkers([
			{ status: 200 },
			cfOk([zone]),
			cfOk([staleRoute]),
			cfOk({ ...staleRoute, script: SCRIPT_NAME }),
		]);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);

		expect(calls[3]?.method).toBe("PUT");
		expect(calls[3]?.url).toContain(`/zones/${ZONE_ID}/workers/routes/route-1`);
		expect(calls[3]?.body).toEqual({ pattern: PATTERN, script: SCRIPT_NAME });
	});
});

describe("CloudflareWorkers.upsertProxy — skips route update when script unchanged", () => {
	it("makes no route update call when script already matches", async () => {
		const { workers, calls } = makeWorkers([{ status: 200 }, cfOk([zone]), cfOk([route])]);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);
		expect(calls).toHaveLength(3);
	});
});

describe("CloudflareWorkers — zone resolution", () => {
	it("walks up to apex zone when subdomain is not a direct zone", async () => {
		// putScript, zones.list("wiki.example.com") empty, zones.list("example.com") found, listRoutes, createRoute
		const { workers, calls } = makeWorkers([{ status: 200 }, cfOk([]), cfOk([zone]), cfOk([]), cfOk(route)]);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);
		const zoneLookups = calls.filter((c) => c.url.includes("/zones?"));
		expect(zoneLookups).toHaveLength(2);
		expect(zoneLookups[1]?.url).toContain("name=example.com");
	});

	it("throws ProviderApiError when no zone is found", async () => {
		// putScript, then both zone-lookup candidates ("wiki.example.com", "example.com") come back empty
		const { workers } = makeWorkers([{ status: 200 }, cfOk([]), cfOk([])]);
		await expect(workers.upsertProxy(HOSTNAME, PROXY_CONFIG)).rejects.toThrow(ProviderApiError);
	});

	it("names the zones the token can see when no zone matches (#3391)", async () => {
		// putScript, both candidates empty, then the listing of the token's zones
		const { workers } = makeWorkers([
			{ status: 200 },
			cfOk([]),
			cfOk([]),
			cfOk([{ ...zone, id: "zone-other", name: "rando-id.dev" }]),
		]);
		const err = await workers.upsertProxy(HOSTNAME, PROXY_CONFIG).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(404);
		expect((err as Error).message).toBe(
			`No Cloudflare zone found for domain: ${HOSTNAME}; this token sees 1 zone: rando-id.dev (a token scoped to other zones cannot manage this domain)`
		);
	});

	it("keeps the plain message when the token's zones cannot be listed", async () => {
		const { workers } = makeWorkers([
			{ status: 200 },
			cfOk([]),
			cfOk([]),
			{ status: 403, body: { success: false, errors: [], result: null } },
		]);
		const err = await workers.upsertProxy(HOSTNAME, PROXY_CONFIG).catch((e: unknown) => e);
		expect((err as Error).message).toBe(`No Cloudflare zone found for domain: ${HOSTNAME}`);
		expect((err as ProviderApiError).status).toBe(404);
	});

	it("uses cached zone id on second call", async () => {
		// 1st upsertProxy: putScript, zones.list (resolves + caches), listRoutes (matches, no write)
		// 2nd upsertProxy: putScript, [zone cached — no zones.list], listRoutes (matches, no write)
		const { workers, calls } = makeWorkers([
			{ status: 200 },
			cfOk([zone]),
			cfOk([route]),
			{ status: 200 },
			cfOk([route]),
		]);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);
		await workers.upsertProxy(HOSTNAME, PROXY_CONFIG);
		const zoneLookups = calls.filter((c) => c.url.includes("/zones?"));
		expect(zoneLookups).toHaveLength(1);
	});
});

describe("CloudflareWorkers — error handling", () => {
	it("throws ProviderApiError when putScript returns non-ok", async () => {
		const { workers } = makeWorkers([{ status: 403, text: "Forbidden" }]);
		await expect(workers.upsertProxy(HOSTNAME, PROXY_CONFIG)).rejects.toThrow(
			`Cloudflare PUT /accounts/${ACCOUNT}/workers/scripts/${SCRIPT_NAME} → 403`
		);
	});

	it("throws ProviderApiError when listRoutes returns non-ok status", async () => {
		// a read that answers 500 is sent again, so the failure has to persist for it to surface
		const serverError = { status: 500, text: "server error" };
		const { workers, calls } = makeWorkers([{ status: 200 }, cfOk([zone]), serverError, serverError, serverError]);
		await expect(workers.upsertProxy(HOSTNAME, PROXY_CONFIG)).rejects.toThrow(
			`Cloudflare GET /zones/${ZONE_ID}/workers/routes → 500 (after 3 attempts)`
		);
		expect(calls).toHaveLength(5);
	});

	it("throws ProviderApiError when listRoutes returns success:false", async () => {
		const { workers } = makeWorkers([
			{ status: 200 },
			cfOk([zone]),
			{ status: 200, body: { success: false, errors: [{ message: "bad" }], result: null } },
		]);
		await expect(workers.upsertProxy(HOSTNAME, PROXY_CONFIG)).rejects.toThrow(ProviderApiError);
	});
});

describe("CloudflareWorkers.whoami", () => {
	it("reports ok and the script count — no specific script needed", async () => {
		const script = { id: "wiki-proxy" };
		const { workers, calls } = makeWorkers([cfOk([script, { id: "sentinel" }])]);
		const result = await workers.whoami();
		expect(result).toEqual({ ok: true, scripts: 2 });
		expect(calls[0]?.url).toBe(`${BASE}/accounts/${ACCOUNT}/workers/scripts`);
		expect(calls[0]?.method).toBe("GET");
	});

	it("propagates a token/API error instead of swallowing it", async () => {
		const { workers } = makeWorkers([{ status: 403, body: { success: false, errors: [], result: null } }]);
		await expect(workers.whoami()).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("CloudflareWorkers.setSecret", () => {
	it("sets one secret on an existing script, without uploading code", async () => {
		const { workers, calls } = makeWorkers([cfOk({ name: "COMLINK_SENTRY_SECRET", type: "secret_text" })]);
		await workers.setSecret("comlink", "COMLINK_SENTRY_SECRET", "shh");
		expect(calls).toHaveLength(1);
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/comlink/secrets`);
		expect(calls[0]?.body).toEqual({ name: "COMLINK_SENTRY_SECRET", text: "shh", type: "secret_text" });
	});
});

describe("CloudflareWorkers.secretNames", () => {
	it("lists the names of a script's secrets, never their values", async () => {
		const { workers, calls } = makeWorkers([
			cfOk([
				{ name: "COMLINK_SENTRY_SECRET", type: "secret_text" },
				{ name: "COMLINK_SENTRY_WEBHOOK", type: "secret_text" },
			]),
		]);
		expect(await workers.secretNames("comlink")).toEqual(["COMLINK_SENTRY_SECRET", "COMLINK_SENTRY_WEBHOOK"]);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/comlink/secrets`);
	});
});

describe("CloudflareWorkers.inspectScript", () => {
	const host = "comlink.example.com";

	it("reports the routes that point at the script and the names of its secrets, never a value", async () => {
		const { workers, calls } = makeWorkers([
			cfOk([{ id: "other" }, { id: "comlink" }]),
			cfOk([zone]),
			cfOk([
				{ id: "r1", pattern: `${host}/*`, script: "comlink" },
				{ id: "r2", pattern: "wiki.example.com/*", script: "other" },
				{ id: "r3", pattern: "none.example.com/*", script: null },
			]),
			cfOk([{ name: "COMLINK_SENTRY_WEBHOOK", type: "secret_text", text: "sentinel-secret" }]),
		]);
		const state = await workers.inspectScript("comlink", host);
		expect(state).toEqual({ exists: true, routes: [`${host}/*`], bindingNames: ["COMLINK_SENTRY_WEBHOOK"] });
		expect(JSON.stringify(state)).not.toContain("sentinel-secret");
		expect(calls.every((c) => c.method === "GET")).toBe(true);
	});

	it("reports a script that is not deployed without reading its routes or secrets", async () => {
		const { workers, calls } = makeWorkers([cfOk([{ id: "other" }])]);
		expect(await workers.inspectScript("comlink", host)).toEqual({ exists: false, routes: [], bindingNames: [] });
		expect(calls).toHaveLength(1);
	});
});

describe("CloudflareWorkers.deployScript", () => {
	it("deploys the given code and returns the script name", async () => {
		const { workers, calls } = makeWorkers([{ status: 200 }]);
		const result = await workers.deployScript("sentinel", { code: "export default { fetch() {} };" });

		expect(calls).toHaveLength(1);
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/sentinel`);
		expect(result).toEqual({ scriptName: "sentinel" });
	});

	it("sets every secret in config.secrets", async () => {
		const { workers, calls } = makeWorkers([
			{ status: 200 }, // putScript
			cfOk({ name: "WEBHOOK_SECRET", type: "secret_text" }),
			cfOk({ name: "APP_PRIVATE_KEY", type: "secret_text" }),
		]);
		await workers.deployScript("sentinel", {
			code: "export default {};",
			secrets: { WEBHOOK_SECRET: "shh", APP_PRIVATE_KEY: "-----BEGIN..." },
		});

		expect(calls[1]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/sentinel/secrets`);
		expect(calls[1]?.body).toEqual({ name: "WEBHOOK_SECRET", text: "shh", type: "secret_text" });
		expect(calls[2]?.body).toEqual({ name: "APP_PRIVATE_KEY", text: "-----BEGIN...", type: "secret_text" });
	});

	it("creates a route for each pattern in config.routes that doesn't already exist", async () => {
		const { workers, calls } = makeWorkers([
			{ status: 200 }, // putScript
			cfOk([zone]), // zones.list
			cfOk([]), // listRoutes — empty
			cfOk({ id: "r1", pattern: "sentinel.example.com/*", script: "sentinel" }), // createRoute
		]);
		await workers.deployScript("sentinel", { code: "export default {};", routes: ["sentinel.example.com/*"] });

		expect(calls[3]?.method).toBe("POST");
		expect(calls[3]?.url).toContain(`/zones/${ZONE_ID}/workers/routes`);
		expect(calls[3]?.body).toEqual({ pattern: "sentinel.example.com/*", script: "sentinel" });
	});

	it("updates an existing route when its script name differs", async () => {
		const existing = { id: "route-9", pattern: "sentinel.example.com/*", script: "old" };
		const { workers, calls } = makeWorkers([
			{ status: 200 },
			cfOk([zone]),
			cfOk([existing]),
			cfOk({ ...existing, script: "sentinel" }),
		]);
		await workers.deployScript("sentinel", { code: "export default {};", routes: ["sentinel.example.com/*"] });

		expect(calls[3]?.method).toBe("PUT");
		expect(calls[3]?.url).toContain(`/zones/${ZONE_ID}/workers/routes/route-9`);
	});

	it("wires no routes when config.routes is omitted", async () => {
		const { workers, calls } = makeWorkers([{ status: 200 }]);
		await workers.deployScript("sentinel", { code: "export default {};" });
		expect(calls).toHaveLength(1);
	});
});

describe("CloudflareWorkers.latestDeployment", () => {
	const deployment = (
		id: string,
		created_on: string,
		versions: Array<{ version_id: string; percentage: number }>
	) => ({
		id,
		created_on,
		source: "api",
		versions,
	});

	it("reports the newest deployment and that it serves all traffic", async () => {
		const { workers, calls } = makeWorkers([
			cfOk({
				deployments: [
					deployment("old", "2026-01-01T00:00:00Z", [{ version_id: "v1", percentage: 100 }]),
					deployment("new", "2026-02-01T00:00:00Z", [{ version_id: "v2", percentage: 100 }]),
				],
			}),
		]);
		expect(await workers.latestDeployment("comlink")).toEqual({
			id: "new",
			createdAt: "2026-02-01T00:00:00Z",
			active: true,
		});
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain(`/accounts/${ACCOUNT}/workers/scripts/comlink/deployments`);
	});

	it("is not active while a rollout splits traffic between versions", async () => {
		const { workers } = makeWorkers([
			cfOk({
				deployments: [
					deployment("d", "2026-02-01T00:00:00Z", [
						{ version_id: "v1", percentage: 60 },
						{ version_id: "v2", percentage: 40 },
					]),
				],
			}),
		]);
		expect(await workers.latestDeployment("comlink")).toMatchObject({ active: false });
	});

	it("is not active with no versions, and is null with no deployments", async () => {
		const empty = makeWorkers([cfOk({ deployments: [deployment("d", "2026-02-01T00:00:00Z", [])] })]);
		expect(await empty.workers.latestDeployment("comlink")).toMatchObject({ active: false });
		const none = makeWorkers([cfOk({ deployments: [] })]);
		expect(await none.workers.latestDeployment("comlink")).toBeNull();
		const bare = makeWorkers([cfOk({})]);
		expect(await bare.workers.latestDeployment("comlink")).toBeNull();
	});
});

describe("CloudflareWorkers.proxyScriptName", () => {
	it("is the name upsertProxy deploys under", () => {
		const { workers } = makeWorkers([]);
		expect(workers.proxyScriptName(HOSTNAME)).toBe(SCRIPT_NAME);
	});
});
