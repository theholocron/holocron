import { ProviderApiError } from "@theholocron/http-client";
import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../index.js";
import { REPO, stubFetch, TOKEN } from "../test-helpers.js";

describe("repos", () => {
	it("GET /repos/{owner}/{name}", async () => {
		const { fetch, calls } = stubFetch([{ body: { default_branch: "main", full_name: REPO } }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.repos.getRepo(REPO);
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo");
		expect(calls[0]?.method).toBe("GET");
		expect(result.default_branch).toBe("main");
	});

	it("PATCH /repos/{owner}/{name} for updateRepo", async () => {
		const { fetch, calls } = stubFetch([{ status: 204 }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.repos.updateRepo(REPO, { allow_squash_merge: true });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.body).toMatchObject({ allow_squash_merge: true });
	});

	it("GET /repos/{owner}/{name}/contents/{path}", async () => {
		const { fetch, calls } = stubFetch([{ body: { content: "e30K", encoding: "base64" } }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.repos.getContents(REPO, "holocron.config.json");
		expect(calls[0]?.url).toContain("/contents/holocron.config.json");
	});

	describe("generateFromTemplate", () => {
		const TEMPLATE = "theholocron/node-template";
		const made = { id: 1, default_branch: "main", full_name: REPO, clone_url: `https://github.com/${REPO}.git` };
		const fail = async (status: number, body: unknown, input = { owner: "theholocron", name: "test-repo" }) => {
			const { fetch } = stubFetch([{ status, body }]);
			const client = createGitHubClient({ token: TOKEN, fetch });
			return client.repos.generateFromTemplate(TEMPLATE, input).catch((e: unknown) => e);
		};

		it("POSTs /repos/{template}/generate and returns the new repository on a 201", async () => {
			const { fetch, calls } = stubFetch([{ status: 201, body: made }]);
			const client = createGitHubClient({ token: TOKEN, fetch });
			const result = await client.repos.generateFromTemplate(TEMPLATE, {
				owner: "theholocron",
				name: "test-repo",
				description: "d",
				private: false,
			});
			expect(calls[0]?.url).toContain("/repos/theholocron/node-template/generate");
			expect(calls[0]?.method).toBe("POST");
			expect(calls[0]?.body).toEqual({
				owner: "theholocron",
				name: "test-repo",
				private: false,
				description: "d",
			});
			expect(result.clone_url).toBe(made.clone_url);
		});

		it("makes it private and sends no description by default", async () => {
			const { fetch, calls } = stubFetch([{ status: 201, body: made }]);
			const client = createGitHubClient({ token: TOKEN, fetch });
			await client.repos.generateFromTemplate(TEMPLATE, { owner: "theholocron", name: "test-repo" });
			expect(calls[0]?.body).toEqual({ owner: "theholocron", name: "test-repo", private: true });
		});

		it("says a taken name is left alone on a 422", async () => {
			const err = await fail(422, {
				message: "Repository creation failed.",
				errors: [{ message: "name already exists on this account" }],
			});
			expect(err).toBeInstanceOf(ProviderApiError);
			expect((err as ProviderApiError).status).toBe(422);
			expect((err as ProviderApiError).message).toMatch(/already exists; it was not touched/);
			expect(String((err as ProviderApiError).details)).toContain("already exists");
		});

		it("names the permissions a 403 lacks", async () => {
			const err = await fail(403, { message: "Resource not accessible by personal access token" });
			expect((err as ProviderApiError).status).toBe(403);
			expect((err as ProviderApiError).message).toMatch(
				/Administration: write.*Contents: read on theholocron\/node-template/
			);
		});

		it("says what a 404 can mean", async () => {
			const err = await fail(404, { message: "Not Found" });
			expect((err as ProviderApiError).status).toBe(404);
			expect((err as ProviderApiError).message).toMatch(
				/node-template was not found, or the token cannot see it/
			);
		});

		it("returns any other API error as it came, and a 422 that is not a taken name", async () => {
			const other = await fail(422, { message: "Validation Failed" });
			expect((other as ProviderApiError).message).not.toMatch(/already exists/);
			const server = await fail(500, { message: "boom" });
			expect((server as ProviderApiError).status).toBe(500);
		});
	});
});
