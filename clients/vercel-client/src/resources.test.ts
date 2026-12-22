import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createVercelClient } from "./index.js";

const TOKEN = "vercel-test-token";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { client: createVercelClient({ token: TOKEN, fetch }), calls };
}

describe("user.currentToken", () => {
	it("GET /v5/user/tokens/current and returns the token's description", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { token: { id: "tok_1", name: "ci-deploy-token", createdAt: 1_700_000_000_000 } } },
		]);
		const client = createVercelClient({ token: "t", fetch });
		const result = await client.user.currentToken();
		expect(calls[0]?.url).toContain("/v5/user/tokens/current");
		expect(result.token).toMatchObject({ id: "tok_1", name: "ci-deploy-token" });
	});
});

describe("user.createToken", () => {
	it("POST /v3/user/tokens with the name and expiry, and returns the value once", async () => {
		const { client, calls } = makeClient([{ body: { token: { id: "tok_2" }, bearerToken: "vc_secret" } }]);
		const result = await client.user.createToken({ name: "ci", expiresAt: 1_800_000_000_000 });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v3/user/tokens");
		expect(calls[0]?.body).toEqual({ name: "ci", expiresAt: 1_800_000_000_000 });
		expect(result.bearerToken).toBe("vc_secret");
	});
});

describe("user.deleteToken", () => {
	it("DELETE /v3/user/tokens/{id} and returns the deleted id", async () => {
		const { client, calls } = makeClient([{ body: { tokenId: "tok_3" } }]);
		const result = await client.user.deleteToken("tok_3");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/v3/user/tokens/tok_3");
		expect(result.tokenId).toBe("tok_3");
	});

	it("encodes the id in the path", async () => {
		const { client, calls } = makeClient([{ body: {} }]);
		await client.user.deleteToken("a/b?c");
		expect(calls[0]?.url).toContain("/v3/user/tokens/a%2Fb%3Fc");
	});
});

describe("user.get", () => {
	it("GET /v2/user", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					user: {
						id: "u1",
						email: "n@example.com",
						username: "newton",
					},
				},
			},
		]);
		const result = await client.user.get();
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v2/user");
		expect(result.user?.username).toBe("newton");
	});
});

describe("projects.list", () => {
	it("GET /v10/projects", async () => {
		const { client, calls } = makeClient([{ body: { projects: [{ id: "p1", name: "my-app" }] } }]);
		const result = await client.projects.list();
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v10/projects");
		expect(result.projects[0]?.name).toBe("my-app");
	});
});

describe("projects.get", () => {
	it("GET /v10/projects/{nameOrId}", async () => {
		const { client, calls } = makeClient([{ body: { id: "p1", name: "my-app", framework: "nextjs" } }]);
		const result = await client.projects.get("my-app");
		expect(calls[0]?.url).toContain("/v10/projects/my-app");
		expect(result.framework).toBe("nextjs");
	});
});

describe("projects.create", () => {
	it("POST /v11/projects with name and framework", async () => {
		const { client, calls } = makeClient([
			{
				status: 200,
				body: { id: "p2", name: "new-app", framework: "nextjs" },
			},
		]);
		await client.projects.create({ name: "new-app", framework: "nextjs" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v11/projects");
		expect(calls[0]?.body).toMatchObject({
			name: "new-app",
			framework: "nextjs",
		});
	});

	it("sends a null framework, which asks for no preset", async () => {
		const { client, calls } = makeClient([{ body: { id: "p2", name: "fn", framework: null } }]);
		await client.projects.create({ name: "fn", framework: null });
		expect(calls[0]?.body).toEqual({ name: "fn", framework: null });
	});

	it("includes gitRepository when repo is provided", async () => {
		const { client, calls } = makeClient([{ body: { id: "p2", name: "new-app" } }]);
		await client.projects.create({ name: "new-app", repo: "org/repo" });
		expect(calls[0]?.body).toMatchObject({
			gitRepository: { type: "github", repo: "org/repo" },
		});
	});
});

describe("projects.update", () => {
	it("sends a framework, null included, and nothing else it was not given", async () => {
		const { client, calls } = makeClient([{ body: { id: "p1", name: "fn", framework: null } }]);
		await client.projects.update("p1", { framework: null });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.body).toEqual({ framework: null });
	});

	it("PATCH /v9/projects/{id}", async () => {
		const { client, calls } = makeClient([{ body: { id: "p1", name: "my-app" } }]);
		await client.projects.update("p1", {
			previewDeploymentsDisabled: true,
		});
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toContain("/v9/projects/p1");
		expect(calls[0]?.body).toMatchObject({
			previewDeploymentsDisabled: true,
		});
	});

	it("includes gitProviderOptions when provided", async () => {
		const { client, calls } = makeClient([{ body: { id: "p1", name: "my-app" } }]);
		await client.projects.update("p1", {
			gitProviderOptions: { createDeployments: true },
		});
		expect(calls[0]?.body).toMatchObject({
			gitProviderOptions: { createDeployments: true },
		});
	});
});

describe("env.list", () => {
	it("GET /v9/projects/{id}/env", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					envs: [{ id: "e1", key: "API_URL", target: ["production"] }],
				},
			},
		]);
		const result = await client.env.list("p1");
		expect(calls[0]?.url).toContain("/v9/projects/p1/env");
		expect(result.envs[0]?.key).toBe("API_URL");
	});
});

describe("env.set", () => {
	it("POST /v10/projects/{id}/env?upsert=true", async () => {
		const { client, calls } = makeClient([{ body: { id: "e2", key: "DB_URL", target: ["production"] } }]);
		await client.env.set("p1", "production", "DB_URL", "postgres://...");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v10/projects/p1/env");
		expect(calls[0]?.url).toContain("upsert=true");
		expect(calls[0]?.body).toMatchObject({
			key: "DB_URL",
			value: "postgres://...",
			target: ["production"],
			type: "encrypted",
		});
	});

	it("sends the type it is given", async () => {
		const { client, calls } = makeClient([{ body: { id: "e3", key: "DB_URL", target: ["production"] } }]);
		await client.env.set("p1", "production", "DB_URL", "postgres://...", "sensitive");
		expect(calls[0]?.body).toMatchObject({ type: "sensitive" });
	});
});

describe("env.setBranch", () => {
	const OTHER = { id: "e1", key: "API_URL", target: ["preview"], gitBranch: null };
	const MINE = { id: "e2", key: "API_URL", target: ["preview"], gitBranch: "feat/x" };

	it("makes a preview variable scoped to the branch when there is none, and leaves the others alone", async () => {
		const { client, calls } = makeClient([{ body: { envs: [OTHER] } }, { body: { id: "e3" } }]);
		await client.env.setBranch("p1", "API_URL", "https://x-api.rando-id.dev", "feat/x");
		expect(calls[0]?.method).toBe("GET");
		expect(calls[1]?.method).toBe("POST");
		expect(calls[1]?.url).toContain("/v10/projects/p1/env");
		expect(calls[1]?.url).not.toContain("upsert");
		expect(calls[1]?.body).toEqual({
			key: "API_URL",
			value: "https://x-api.rando-id.dev",
			target: ["preview"],
			gitBranch: "feat/x",
			type: "encrypted",
		});
		expect(calls).toHaveLength(2);
	});

	it("changes the value of the branch's own variable, never the unscoped one", async () => {
		const { client, calls } = makeClient([{ body: { envs: [OTHER, MINE] } }, { body: { id: "e2" } }]);
		await client.env.setBranch("p1", "API_URL", "https://new.rando-id.dev", "feat/x");
		expect(calls[1]?.method).toBe("PATCH");
		expect(calls[1]?.url).toContain("/v9/projects/p1/env/e2");
		expect(calls[1]?.body).toEqual({ value: "https://new.rando-id.dev", type: "encrypted" });
	});

	it("reads again and changes the variable when another run made it first (409)", async () => {
		const { client, calls } = makeClient([
			{ body: { envs: [] } },
			{ status: 409, body: { error: { code: "ENV_ALREADY_EXISTS", message: "exists" } } },
			{ body: { envs: [MINE] } },
			{ body: { id: "e2" } },
		]);
		await client.env.setBranch("p1", "API_URL", "https://x.rando-id.dev", "feat/x");
		expect(calls.map((c) => c.method)).toEqual(["GET", "POST", "GET", "PATCH"]);
	});

	it("rethrows a 409 when the variable cannot be found afterwards, and any other error", async () => {
		const conflict = makeClient([{ body: { envs: [] } }, { status: 409, body: {} }, { body: { envs: [] } }]);
		await expect(conflict.client.env.setBranch("p1", "API_URL", "v", "feat/x")).rejects.toMatchObject({
			status: 409,
		});
		const denied = makeClient([{ body: { envs: [] } }, { status: 403, body: {} }]);
		await expect(denied.client.env.setBranch("p1", "API_URL", "v", "feat/x")).rejects.toMatchObject({
			status: 403,
		});
	});
});

describe("env.removeBranch", () => {
	const MINE = { id: "e2", key: "API_URL", target: ["preview"], gitBranch: "feat/x" };

	it("DELETEs only the variable scoped to the branch", async () => {
		const { client, calls } = makeClient([
			{ body: { envs: [{ ...MINE, id: "e1", gitBranch: null }, MINE, { ...MINE, id: "e9", key: "OTHER" }] } },
			{ body: {} },
		]);
		await expect(client.env.removeBranch("p1", "API_URL", "feat/x")).resolves.toBe(true);
		expect(calls[1]?.method).toBe("DELETE");
		expect(calls[1]?.url).toContain("/v9/projects/p1/env/e2");
	});

	it("is a no-op when the branch has no such variable", async () => {
		const { client, calls } = makeClient([{ body: { envs: [{ ...MINE, gitBranch: "other" }] } }]);
		await expect(client.env.removeBranch("p1", "API_URL", "feat/x")).resolves.toBe(false);
		expect(calls).toHaveLength(1);
	});

	it("treats a variable gone between the read and the delete (404) as removed already", async () => {
		const { client } = makeClient([{ body: { envs: [MINE] } }, { status: 404, body: {} }]);
		await expect(client.env.removeBranch("p1", "API_URL", "feat/x")).resolves.toBe(false);
	});

	it("rethrows any other failure", async () => {
		const { client } = makeClient([{ body: { envs: [MINE] } }, { status: 500, body: {} }]);
		await expect(client.env.removeBranch("p1", "API_URL", "feat/x")).rejects.toMatchObject({ status: 500 });
	});
});

describe("deployments.trigger", () => {
	it("POST /v13/deployments with gitSource", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "BUILDING",
				},
			},
		]);
		const result = await client.deployments.trigger({
			projectName: "my-app",
			branch: "main",
			repoId: 12345,
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v13/deployments");
		expect(calls[0]?.body).toMatchObject({
			name: "my-app",
			gitSource: { type: "github", ref: "main", repoId: 12345 },
		});
		expect(result.id).toBe("d1");
	});

	it("sends a full commit SHA as sha as well as ref", async () => {
		const sha = "0123456789abcdef0123456789abcdef01234567";
		const { client, calls } = makeClient([{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } }]);
		await client.deployments.trigger({ projectName: "my-app", branch: sha, repoId: 1 });
		expect((calls[0]?.body as { gitSource: unknown }).gitSource).toEqual({
			type: "github",
			ref: sha,
			sha,
			repoId: 1,
		});
	});

	it("labels a commit SHA with gitBranch as its ref and ignores gitBranch for a branch name (#3378)", async () => {
		const sha = "0123456789abcdef0123456789abcdef01234567";
		const { client, calls } = makeClient([
			{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } },
			{ body: { id: "d2", url: "x.vercel.app", readyState: "BUILDING" } },
		]);
		await client.deployments.trigger({ projectName: "my-app", branch: sha, gitBranch: "preview", repoId: 1 });
		expect((calls[0]?.body as { gitSource: unknown }).gitSource).toEqual({
			type: "github",
			ref: "preview",
			sha,
			repoId: 1,
		});
		await client.deployments.trigger({ projectName: "my-app", branch: "feature", gitBranch: "preview", repoId: 1 });
		expect((calls[1]?.body as { gitSource: { ref: string } }).gitSource.ref).toBe("feature");
	});

	it("sends no sha for a branch name, even a hex-looking short one", async () => {
		const { client, calls } = makeClient([{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } }]);
		await client.deployments.trigger({ projectName: "my-app", branch: "deadbeef", repoId: 1 });
		expect((calls[0]?.body as { gitSource: object }).gitSource).not.toHaveProperty("sha");
	});

	it("sends meta when given", async () => {
		const { client, calls } = makeClient([{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } }]);
		await client.deployments.trigger({
			projectName: "my-app",
			branch: "b",
			repoId: 1,
			meta: { holocronPreview: "r-pr-1" },
		});
		expect((calls[0]?.body as { meta: unknown }).meta).toEqual({ holocronPreview: "r-pr-1" });
	});

	it("includes target when provided", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "QUEUED",
				},
			},
		]);
		await client.deployments.trigger({
			projectName: "my-app",
			branch: "main",
			repoId: 12345,
			target: "production",
		});
		expect(calls[0]?.body).toMatchObject({ target: "production" });
	});

	it("skips the build cache with the build variable VERCEL_FORCE_NO_BUILD_CACHE=1 when asked (#3388)", async () => {
		const { client, calls } = makeClient([{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } }]);
		await client.deployments.trigger({ projectName: "my-app", branch: "main", repoId: 1, noBuildCache: true });
		expect((calls[0]?.body as { build: unknown }).build).toEqual({ env: { VERCEL_FORCE_NO_BUILD_CACHE: "1" } });
	});

	it("sends no build variables unless the cache is to be skipped", async () => {
		const { client, calls } = makeClient([
			{ body: { id: "d1", url: "x.vercel.app", readyState: "BUILDING" } },
			{ body: { id: "d2", url: "x.vercel.app", readyState: "BUILDING" } },
		]);
		await client.deployments.trigger({ projectName: "my-app", branch: "main", repoId: 1 });
		await client.deployments.trigger({ projectName: "my-app", branch: "main", repoId: 1, noBuildCache: false });
		expect(calls[0]?.body).not.toHaveProperty("build");
		expect(calls[1]?.body).not.toHaveProperty("build");
	});
});

describe("deployments.create", () => {
	it("POST /v13/deployments with base64-encoded inline files, no gitSource", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "QUEUED",
				},
			},
		]);
		const result = await client.deployments.create({
			projectName: "my-app",
			files: [{ file: "api/webhook.js", content: "export default () => {};" }],
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v13/deployments");
		expect(calls[0]?.body).toMatchObject({
			name: "my-app",
			files: [
				{
					file: "api/webhook.js",
					data: Buffer.from("export default () => {};", "utf8").toString("base64"),
					encoding: "base64",
				},
			],
			projectSettings: { framework: null },
		});
		expect((calls[0]?.body as { gitSource?: unknown }).gitSource).toBeUndefined();
		expect(result.id).toBe("d1");
	});

	it("passes framework through when set, and target when provided", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "QUEUED",
				},
			},
		]);
		await client.deployments.create({
			projectName: "my-app",
			files: [{ file: "index.js", content: "x" }],
			framework: "nextjs",
			target: "production",
		});
		expect(calls[0]?.body).toMatchObject({
			projectSettings: { framework: "nextjs" },
			target: "production",
		});
	});

	it("sends installCommand as a project setting when given, and leaves it out otherwise", async () => {
		const { client, calls } = makeClient([
			{ body: { id: "d1", url: "my-app.vercel.app", readyState: "QUEUED" } },
			{ body: { id: "d2", url: "my-app.vercel.app", readyState: "QUEUED" } },
		]);
		await client.deployments.create({
			projectName: "my-app",
			files: [{ file: "index.js", content: "x" }],
			installCommand: "npm install --legacy-peer-deps",
		});
		await client.deployments.create({ projectName: "my-app", files: [{ file: "index.js", content: "x" }] });
		expect((calls[0]?.body as { projectSettings: unknown }).projectSettings).toEqual({
			framework: null,
			installCommand: "npm install --legacy-peer-deps",
		});
		expect((calls[1]?.body as { projectSettings: unknown }).projectSettings).toEqual({ framework: null });
	});

	it("omits target for a preview deployment", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "QUEUED",
				},
			},
		]);
		await client.deployments.create({
			projectName: "my-app",
			files: [{ file: "index.js", content: "x" }],
		});
		expect((calls[0]?.body as { target?: unknown }).target).toBeUndefined();
	});
});

describe("deployments.create meta", () => {
	it("sends the creator's own tags as meta, and omits it when there are none", async () => {
		const { client, calls } = makeClient([
			{ body: { id: "d1", url: "a.vercel.app", readyState: "QUEUED" } },
			{ body: { id: "d2", url: "b.vercel.app", readyState: "QUEUED" } },
			{ body: { id: "d3", url: "c.vercel.app", readyState: "QUEUED" } },
		]);
		const files = [{ file: "index.js", content: "x" }];
		await client.deployments.create({ projectName: "p", files, meta: { holocronPreview: "holocron-pr-7" } });
		await client.deployments.create({ projectName: "p", files, meta: {} });
		await client.deployments.create({ projectName: "p", files });
		expect(calls[0]?.body).toMatchObject({ meta: { holocronPreview: "holocron-pr-7" } });
		expect(calls[1]?.body).not.toHaveProperty("meta");
		expect(calls[2]?.body).not.toHaveProperty("meta");
	});
});

describe("deployments.list", () => {
	it("GET /v6/deployments for the project, 100 to a page, and returns each deployment's meta", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					deployments: [
						{
							id: "d1",
							url: "a.vercel.app",
							readyState: "READY",
							meta: { holocronPreview: "holocron-pr-7" },
						},
					],
					pagination: { next: 1700000000000 },
				},
			},
		]);
		const page = await client.deployments.list({ projectId: "sentinel" });
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v6/deployments");
		expect(calls[0]?.url).toContain("projectId=sentinel");
		expect(calls[0]?.url).toContain("limit=100");
		expect(calls[0]?.url).not.toContain("until=");
		expect(page.deployments[0]?.meta?.holocronPreview).toBe("holocron-pr-7");
		expect(page.pagination?.next).toBe(1700000000000);
	});

	it("passes the page size and where the next page starts", async () => {
		const { client, calls } = makeClient([{ body: { deployments: [] } }]);
		await client.deployments.list({ projectId: "sentinel", limit: 20, until: 1700000000000 });
		expect(calls[0]?.url).toContain("limit=20");
		expect(calls[0]?.url).toContain("until=1700000000000");
	});
});

describe("deployments.remove", () => {
	it("DELETE /v13/deployments/{id}", async () => {
		const { client, calls } = makeClient([{ body: { uid: "d1", state: "DELETED" } }]);
		const result = await client.deployments.remove("d1");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/v13/deployments/d1");
		expect(result).toEqual({ uid: "d1", state: "DELETED" });
	});

	it("encodes the id", async () => {
		const { client, calls } = makeClient([{ body: { uid: "x", state: "DELETED" } }]);
		await client.deployments.remove("a/b");
		expect(calls[0]?.url).toContain("/v13/deployments/a%2Fb");
	});
});

describe("deployments.get", () => {
	it("GET /v13/deployments/{id}", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "d1",
					url: "my-app.vercel.app",
					readyState: "READY",
				},
			},
		]);
		const result = await client.deployments.get("d1");
		expect(calls[0]?.url).toContain("/v13/deployments/d1");
		expect(result.readyState).toBe("READY");
	});

	it("returns the deployment's checks and the address of its page (#3388)", async () => {
		const { client } = makeClient([
			{
				body: {
					id: "dpl_d1",
					url: "my-app.vercel.app",
					readyState: "READY",
					checks: { "deployment-alias": { state: "failed" } },
					inspectorUrl: "https://vercel.com/acme/my-app/d1",
				},
			},
		]);
		const result = await client.deployments.get("dpl_d1");
		expect(result.checks).toEqual({ "deployment-alias": { state: "failed" } });
		expect(result.inspectorUrl).toBe("https://vercel.com/acme/my-app/d1");
	});
});

describe("aliases.get", () => {
	it("GET /v4/aliases/{alias} and returns the deployment the alias serves (#3388)", async () => {
		const { client, calls } = makeClient([{ body: { alias: "rando.id", deploymentId: "dpl_old" } }]);
		const result = await client.aliases.get("rando.id");
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v4/aliases/rando.id");
		expect(result).toEqual({ alias: "rando.id", deploymentId: "dpl_old" });
	});

	it("encodes the alias in the path", async () => {
		const { client, calls } = makeClient([{ body: { alias: "a/b", deploymentId: null } }]);
		await client.aliases.get("a/b?c");
		expect(calls[0]?.url).toContain("/v4/aliases/a%2Fb%3Fc");
	});
});

describe("domains.list", () => {
	it("GET /v9/projects/{id}/domains", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					domains: [{ name: "sentinel.theholocron.dev", apexName: "theholocron.dev", verified: true }],
				},
			},
		]);
		const result = await client.domains.list("prj_123");
		expect(calls[0]?.url).toContain("/v9/projects/prj_123/domains");
		expect(result.domains).toHaveLength(1);
		expect(result.domains[0]?.name).toBe("sentinel.theholocron.dev");
	});
});

describe("domains.add", () => {
	it("POST /v10/projects/{id}/domains with the domain name", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					name: "sentinel.theholocron.dev",
					apexName: "theholocron.dev",
					verified: false,
					verification: [
						{
							type: "CNAME",
							domain: "sentinel.theholocron.dev",
							value: "d1d4fc829fe7bc7c.vercel-dns-017.com",
							reason: "Set the following record on your DNS provider to continue",
						},
					],
				},
			},
		]);
		const result = await client.domains.add("prj_123", "sentinel.theholocron.dev");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v10/projects/prj_123/domains");
		expect(calls[0]?.body).toEqual({ name: "sentinel.theholocron.dev" });
		expect(result.verified).toBe(false);
		expect(result.verification?.[0]?.value).toBe("d1d4fc829fe7bc7c.vercel-dns-017.com");
	});
});

describe("domains.add with a git branch", () => {
	it("sends gitBranch in the body", async () => {
		const { client, calls } = makeClient([
			{ body: { name: "preview-api.rando-id.dev", apexName: "rando-id.dev", verified: true } },
		]);
		await client.domains.add("prj_123", "preview-api.rando-id.dev", { gitBranch: "main" });
		expect(calls[0]?.body).toEqual({ name: "preview-api.rando-id.dev", gitBranch: "main" });
	});
});

describe("domains.update", () => {
	it("PATCH /v9/projects/{id}/domains/{domain} with the git branch", async () => {
		const { client, calls } = makeClient([
			{ body: { name: "preview-api.rando-id.dev", apexName: "rando-id.dev", verified: true, gitBranch: "main" } },
		]);
		const result = await client.domains.update("prj_123", "preview-api.rando-id.dev", { gitBranch: "main" });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toContain("/v9/projects/prj_123/domains/preview-api.rando-id.dev");
		expect(calls[0]?.body).toEqual({ gitBranch: "main" });
		expect(result.gitBranch).toBe("main");
	});

	it("sends null to take a domain off its branch", async () => {
		const { client, calls } = makeClient([
			{ body: { name: "a.example.com", apexName: "example.com", verified: true } },
		]);
		await client.domains.update("prj_123", "a.example.com", { gitBranch: null });
		expect(calls[0]?.body).toEqual({ gitBranch: null });
	});
});

describe("domains.remove", () => {
	it("DELETE /v9/projects/{id}/domains/{domain}", async () => {
		const { client, calls } = makeClient([{ body: {} }]);
		await client.domains.remove("prj_123", "feat-x-api.rando-id.dev");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/v9/projects/prj_123/domains/feat-x-api.rando-id.dev");
	});
});

describe("domains.config", () => {
	it("GET /v6/domains/{domain}/config with projectIdOrName", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					configuredBy: null,
					misconfigured: true,
					recommendedCNAME: [{ rank: 1, value: "d1d4fc829fe7bc7c.vercel-dns-017.com" }],
					recommendedIPv4: [],
				},
			},
		]);
		const result = await client.domains.config("sentinel.theholocron.dev", "prj_123");
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v6/domains/sentinel.theholocron.dev/config");
		expect(calls[0]?.url).toContain("projectIdOrName=prj_123");
		expect(result.misconfigured).toBe(true);
		expect(result.recommendedCNAME[0]?.value).toBe("d1d4fc829fe7bc7c.vercel-dns-017.com");
	});

	it("omits projectIdOrName from the query when not passed", async () => {
		const { client, calls } = makeClient([
			{ body: { configuredBy: "CNAME", misconfigured: false, recommendedCNAME: [], recommendedIPv4: [] } },
		]);
		await client.domains.config("sentinel.theholocron.dev");
		expect(calls[0]?.url).not.toContain("projectIdOrName");
	});
});

describe("webhooks", () => {
	it("list: GET /v1/webhooks returns the bare array", async () => {
		const { client, calls } = makeClient([
			{ body: [{ id: "account_hook_1", url: "https://r.example/vercel", events: ["deployment.error"] }] },
		]);
		const result = await client.webhooks.list();
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/v1/webhooks");
		expect(result[0]?.id).toBe("account_hook_1");
	});

	it("create: POST /v1/webhooks with url, events and projectIds, returns the secret", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					id: "account_hook_2",
					url: "https://r.example/vercel",
					events: ["deployment.error"],
					secret: "s3",
				},
			},
		]);
		const result = await client.webhooks.create({
			url: "https://r.example/vercel",
			events: ["deployment.error"],
			projectIds: ["prj_1"],
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.body).toMatchObject({
			url: "https://r.example/vercel",
			events: ["deployment.error"],
			projectIds: ["prj_1"],
		});
		expect(result.secret).toBe("s3");
	});
});

describe("projects.create rootDirectory", () => {
	it("includes rootDirectory when provided", async () => {
		const { client, calls } = makeClient([{ body: { id: "p2", name: "new-app" } }]);
		await client.projects.create({ name: "new-app", rootDirectory: "apps/web" });
		expect(calls[0]?.body).toMatchObject({ rootDirectory: "apps/web" });
	});
});
