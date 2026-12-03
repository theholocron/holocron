import type { RestClient } from "../utils.js";
import { repoBase } from "../utils.js";

/** A deployment environment of a repository and its protection settings. */
export interface GitHubEnvironment {
	/** The environment's name. */
	name: string;
	/** Minutes to wait before a job that targets the environment may proceed. */
	wait_timer?: number;
	/** Whether the user who triggered a deployment may also approve it. */
	prevent_self_review?: boolean;
	/** The protection rules on the environment; each has a `type` and, for required reviewers, the reviewers. */
	protection_rules?: Array<{
		type: string;
		reviewers?: Array<{
			type: "User" | "Team";
			reviewer: { id: number };
		}>;
	}>;
}

interface EnvironmentsListResponse {
	total_count: number;
	environments: GitHubEnvironment[];
}

const PAGE_SIZE = 100;
/** A stop for a response that never ends; 100 pages is 10,000 environments, far past GitHub's limit. */
const MAX_PAGES = 100;

export function environments(rest: RestClient) {
	return {
		/** Every environment, all pages: GitHub lists 30 by default and at most 100 a page. */
		listEnvironments: async (repo: string): Promise<GitHubEnvironment[]> => {
			const all: GitHubEnvironment[] = [];
			for (let page = 1; page <= MAX_PAGES; page += 1) {
				const r = await rest.request<EnvironmentsListResponse>(
					`${repoBase(repo)}/environments?per_page=${PAGE_SIZE}&page=${page}`
				);
				all.push(...r.environments);
				if (r.environments.length < PAGE_SIZE || all.length >= r.total_count) break;
			}
			return all;
		},

		upsertEnvironment: (repo: string, name: string, body: Record<string, unknown>): Promise<void> =>
			rest.request<void>(`${repoBase(repo)}/environments/${encodeURIComponent(name)}`, {
				method: "PUT",
				body,
			}),

		deleteEnvironment: (repo: string, name: string): Promise<void> =>
			rest.request<void>(`${repoBase(repo)}/environments/${encodeURIComponent(name)}`, {
				method: "DELETE",
				expectNoContent: true,
			}),
	};
}
