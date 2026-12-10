import type { ProbeRow } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, createContext, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("is named for the package and offers the ci and secrets capabilities", () => {
		const plugin = createPlugin({ cliToken: "t", repo: "o/r" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-circleci");
		expect(plugin.capabilities.ci()).toMatchObject({ key: "ci", providerName: "circleci" });
		expect(plugin.capabilities.secrets()).toMatchObject({ key: "secrets", providerName: "circleci" });
	});

	it("writes a secret to the project the environment names", async () => {
		const { fetch, calls } = stubFetch([{ body: { name: "A", value: "xxxx" } }]);
		const plugin = createPlugin({ cliToken: "t", fetch, env: { HOLOCRON_CIRCLECI_PROJECT: "circleci/a/b" } });
		await plugin.capabilities.secrets().setSecret({ kind: "repo" }, "A", "v");
		expect(calls[0]?.url).toContain("/project/circleci/a/b/envvar");
	});

	it("resolves the token on first use, not at load, and builds one client", () => {
		const ctx = createContext({ env: {}, keyring: () => null });
		expect(() => ctx.client()).toThrow(/HOLOCRON_CIRCLECI_TOKEN/);
		const ok = createContext({ cliToken: "t", baseUrl: "https://x.invalid/api/v2" });
		expect(ok.client()).toBe(ok.client());
	});

	it("starts a pipeline through the capability with the stubbed fetch", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { id: "p", state: "created", number: 1, created_at: "t" } },
		]);
		const plugin = createPlugin({ cliToken: "t", repo: "o/r", fetch, baseUrl: "https://x.invalid/api/v2" });
		await plugin.capabilities.ci().startRun?.({ branch: "main" });
		expect(calls[0]?.url).toBe("https://x.invalid/api/v2/project/gh/o/r/pipeline");
	});

	it("whoami reports the login and no failing row", async () => {
		const { fetch } = stubFetch([{ body: { id: "1", login: "newton" } }]);
		const rows = await createPlugin({ cliToken: "tok", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "circleci:whoami:identity")).toMatchObject({ status: "ok" });
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("whoami fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "circleci:whoami:token", status: "fail" });
	});

	it("the connection probe reaches circleci.com, finds the token and never prints it", async () => {
		const rows: ProbeRow[] = [];
		const secrets: Array<string | undefined> = [];
		const urls: string[] = [];
		const fetch = (async (input: string | URL) => {
			urls.push(String(input));
			return new Response(JSON.stringify({ id: "1", login: "n" }), { status: 200 });
		}) as typeof globalThis.fetch;
		await createPlugin({ cliToken: "tok-123", fetch }).probes.connection.run({
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: (v) => void secrets.push(v),
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(urls[0]).toBe("https://circleci.com");
		expect(secrets).toEqual(["tok-123"]);
		expect(JSON.stringify(rows)).not.toContain("tok-123");
	});
});

describe("AUTH_HINT", () => {
	it("mentions the holocron new token command", () => {
		expect(AUTH_HINT).toMatch(/holocron new token circleci/);
	});
});

describe("the project slug and pipeline definition", () => {
	const started = { status: 201, body: { id: "p", state: "created", number: 1, created_at: "t" } };
	const start = async (options: Parameters<typeof createPlugin>[0]) => {
		const { fetch, calls } = stubFetch([started]);
		await createPlugin({ cliToken: "t", fetch, ...options })
			.capabilities.ci()
			.startRun?.({ branch: "main" });
		return calls[0]!;
	};

	it("reads both from the environment", async () => {
		const call = await start({
			repo: "o/r",
			env: { HOLOCRON_CIRCLECI_PROJECT: "circleci/a/b", HOLOCRON_CIRCLECI_PIPELINE_DEFINITION: "d1" },
		});
		expect(call.url).toContain("/project/circleci/a/b/pipeline/run");
		expect(call.body).toMatchObject({ definition_id: "d1" });
	});

	it("takes the options over the environment", async () => {
		const call = await start({
			projectSlug: "circleci/c/d",
			pipelineDefinition: "d2",
			env: { CIRCLECI_PROJECT: "circleci/a/b" },
		});
		expect(call.url).toContain("/project/circleci/c/d/pipeline/run");
		expect(call.body).toMatchObject({ definition_id: "d2" });
	});

	it("refuses a slug without three parts", () => {
		for (const projectSlug of ["circleci/a", "a", "circleci/a/b/c"]) {
			expect(() => createPlugin({ projectSlug, env: {} }).capabilities.ci()).toThrow(/three parts/);
		}
	});
});
