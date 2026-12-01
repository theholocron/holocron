import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../rest.js";
import { GitHubEnvironments } from "./environments.js";

const REPO = "theholocron/holocron";

function makeEnvs(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const rest = createGitHubClient({ token: "pat", fetch });
	const envs = new GitHubEnvironments(rest, { repo: REPO });
	return { envs, calls };
}

describe("GitHubEnvironments", () => {
	it("listEnvironments returns name + wait_timer + reviewers", async () => {
		const { envs, calls } = makeEnvs([
			{
				status: 200,
				body: {
					total_count: 2,
					environments: [
						{
							name: "staging",
							wait_timer: 0,
							prevent_self_review: false,
							protection_rules: [],
						},
						{
							name: "production",
							wait_timer: 5,
							prevent_self_review: true,
							protection_rules: [
								{
									type: "required_reviewers",
									reviewers: [
										{ type: "User", reviewer: { id: 5769156 } },
										{ type: "Team", reviewer: { id: 42 } },
									],
								},
							],
						},
					],
				},
			},
		]);

		const result = await envs.listEnvironments();
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/environments?per_page=100&page=1`);
		expect(result).toHaveLength(2);
		expect(result[0]).toMatchObject({ name: "staging", waitTimer: 0, preventSelfReview: false });
		expect(result[1]).toMatchObject({
			name: "production",
			waitTimer: 5,
			preventSelfReview: true,
			reviewers: [
				{ type: "User", id: 5769156 },
				{ type: "Team", id: 42 },
			],
		});
	});

	it("upsertEnvironment PUTs with the reviewer numeric ids", async () => {
		const { envs, calls } = makeEnvs([{ status: 200, body: { name: "production" } }]);
		await envs.upsertEnvironment({
			name: "production",
			reviewers: [{ type: "User", id: 5769156 }],
			waitTimer: 0,
		});
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/environments/production`);
		expect(calls[0]?.body).toEqual({
			wait_timer: 0,
			reviewers: [{ type: "User", id: 5769156 }],
		});
	});

	it("upsertEnvironment URL-encodes environment names with special chars", async () => {
		const { envs, calls } = makeEnvs([{ status: 200, body: {} }]);
		await envs.upsertEnvironment({ name: "feat/auth review" });
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/environments/feat%2Fauth%20review`);
	});

	it("upsertEnvironment sends only fields the caller provided (preserves API defaults)", async () => {
		const { envs, calls } = makeEnvs([{ status: 200, body: {} }]);
		await envs.upsertEnvironment({ name: "staging" });
		expect(calls[0]?.body).toEqual({});
	});

	it("upsertEnvironment sends preventSelfReview when provided", async () => {
		const { envs, calls } = makeEnvs([{ status: 200, body: {} }]);
		await envs.upsertEnvironment({ name: "staging", preventSelfReview: true });
		expect(calls[0]?.body).toEqual({ prevent_self_review: true });
	});

	it("deleteEnvironment → DELETE", async () => {
		const { envs, calls } = makeEnvs([{ status: 204 }]);
		await envs.deleteEnvironment("staging");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/environments/staging`);
	});

	it("listEnvironments returns undefined reviewers when protection_rules is absent", async () => {
		const { envs } = makeEnvs([
			{
				status: 200,
				body: {
					total_count: 1,
					environments: [{ name: "preview", wait_timer: 0, prevent_self_review: false }],
				},
			},
		]);
		const result = await envs.listEnvironments();
		expect(result[0]?.reviewers).toBeUndefined();
	});
});
