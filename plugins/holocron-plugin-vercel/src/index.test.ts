import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AuthError, createPlugin, VercelDeployment } from "./index.js";

describe("createPlugin", () => {
	it("defers the missing-token AuthError to the first authenticated call", async () => {
		// keyring: () => null — without this, a real "vercel" entry in the
		// local OS keychain (e.g. from `holocron new token vercel <PAT>`)
		// makes resolveToken() succeed, and listProjects() then makes a
		// real network call instead of throwing, hanging until timeout.
		const deployment = createPlugin({ env: {}, keyring: () => null }).capabilities.deployment();
		await expect(deployment.listProjects()).rejects.toBeInstanceOf(AuthError);
	});

	it("wires the deployment capability", () => {
		const plugin = createPlugin({ cliToken: "pat-test" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-vercel");
		expect(plugin.capabilities.deployment()).toBeInstanceOf(VercelDeployment);
	});

	it("passes the configured domain to the deployment capability", () => {
		const deployment = createPlugin({
			cliToken: "pat-test",
			domain: "sentinel.holocron.dev",
		}).capabilities.deployment();
		expect(deployment.domain).toBe("sentinel.holocron.dev");
	});

	it("passes the branch domains to the deployment capability", () => {
		const branchDomains = [{ domain: "web.preview.example.dev", gitBranch: "main" }];
		const deployment = createPlugin({ cliToken: "pat-test", branchDomains }).capabilities.deployment();
		expect(deployment.branchDomains).toEqual(branchDomains);
		expect(createPlugin({ cliToken: "pat-test" }).capabilities.deployment().branchDomains).toBeUndefined();
	});

	it("passes a checked preview domain pattern on, and refuses a bad one when the capability loads", () => {
		const deployment = createPlugin({
			cliToken: "pat-test",
			previewDomain: "<branch-slug>-<app>.rando-id.dev",
		}).capabilities.deployment();
		expect(deployment.previewDomain).toBe("<branch-slug>-<app>.rando-id.dev");
		expect(createPlugin({ cliToken: "pat-test" }).capabilities.deployment().previewDomain).toBeUndefined();
		const bad = createPlugin({ cliToken: "pat-test", previewDomain: "nope.dev" });
		expect(() => bad.capabilities.deployment()).toThrow(/deployment option `previewDomain`/);
	});

	it("passes teamId + fetch through to the REST client", async () => {
		let captured: string | null = null;
		const fakeFetch: typeof fetch = async (input) => {
			captured = typeof input === "string" ? input : input.toString();
			return new Response('{"projects":[]}', { status: 200 });
		};
		const plugin = createPlugin({
			cliToken: "pat-test",
			teamId: "team_xx",
			baseUrl: "https://test.invalid",
			fetch: fakeFetch,
		});
		await plugin.capabilities.deployment().listProjects();
		expect(captured).toBe("https://test.invalid/v10/projects?teamId=team_xx");
	});

	it("reads the team from HOLOCRON_VERCEL_TEAM_ID when none is configured, so no one types it", async () => {
		const urls: string[] = [];
		const fakeFetch: typeof fetch = async (input) => {
			urls.push(typeof input === "string" ? input : input.toString());
			return new Response('{"projects":[]}', { status: 200 });
		};
		const plugin = createPlugin({
			cliToken: "pat-test",
			env: { HOLOCRON_VERCEL_TEAM_ID: "team_env" },
			keyring: () => null,
			baseUrl: "https://test.invalid",
			fetch: fakeFetch,
		});
		await plugin.capabilities.deployment().listProjects();
		expect(urls[0]).toBe("https://test.invalid/v10/projects?teamId=team_env");
	});

	it("lets a configured team win over the environment's", async () => {
		const urls: string[] = [];
		const fakeFetch: typeof fetch = async (input) => {
			urls.push(typeof input === "string" ? input : input.toString());
			return new Response('{"projects":[]}', { status: 200 });
		};
		const plugin = createPlugin({
			cliToken: "pat-test",
			teamId: "team_cfg",
			env: { HOLOCRON_VERCEL_TEAM_ID: "team_env" },
			baseUrl: "https://test.invalid",
			fetch: fakeFetch,
		});
		await plugin.capabilities.deployment().listProjects();
		expect(urls[0]).toContain("teamId=team_cfg");
	});
});

describe("createPlugin — whoami", () => {
	it("reports the user, the token's age and expiry and the declared permissions", async () => {
		const { fetch } = stubFetch([
			{ body: { user: { email: "me@example.com" } } },
			{ body: { token: { createdAt: Date.now() - 86_400_000, expiresAt: Date.now() + 200 * 86_400_000 } } },
		]);
		const rows = await createPlugin({ cliToken: "tok", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "vercel:whoami:identity")).toMatchObject({
			status: "ok",
			detail: "user @ me@example.com",
		});
		expect(rows.find((r) => r.id === "vercel:whoami:expiry")?.status).toBe("ok");
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "vercel:whoami:token", status: "fail" });
	});
});
