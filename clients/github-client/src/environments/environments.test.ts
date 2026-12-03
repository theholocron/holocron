import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../index.js";
import { REPO, stubFetch, TOKEN } from "../test-helpers.js";

describe("environments", () => {
	it("GET /repos/{owner}/{name}/environments", async () => {
		const envs = [{ name: "staging" }, { name: "production" }];
		const { fetch, calls } = stubFetch([{ body: { total_count: 2, environments: envs } }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.environments.listEnvironments(REPO);
		expect(calls[0]?.url).toContain("/environments");
		expect(result).toEqual(envs);
	});

	it("reads every page, so an environment past the first hundred is listed too", async () => {
		const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ name: `env-${from + i}` }));
		const { fetch, calls } = stubFetch([
			{ body: { total_count: 130, environments: page(0, 100) } },
			{ body: { total_count: 130, environments: page(100, 30) } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.environments.listEnvironments(REPO);
		expect(result).toHaveLength(130);
		expect(result.at(-1)).toEqual({ name: "env-129" });
		expect(calls).toHaveLength(2);
		expect(calls[0]?.url).toContain("per_page=100&page=1");
		expect(calls[1]?.url).toContain("page=2");
	});

	it("PUT /repos/{owner}/{name}/environments/{name}", async () => {
		const { fetch, calls } = stubFetch([{ status: 204 }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.environments.upsertEnvironment(REPO, "staging", {
			wait_timer: 0,
		});
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toContain("/environments/staging");
	});

	it("DELETE /repos/{owner}/{name}/environments/{name}", async () => {
		const { fetch, calls } = stubFetch([{ status: 204 }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.environments.deleteEnvironment(REPO, "staging");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/environments/staging");
	});
});
