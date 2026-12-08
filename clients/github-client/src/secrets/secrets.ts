import { readAllPages } from "../paginate/paginate.js";
import type { RestClient } from "../utils.js";
import { repoBase } from "../utils.js";

/** Where a secret lives: the repository, one of its environments, or an organization. */
export type SecretScope =
	{ kind: "repo" } | { kind: "environment"; name: string } | { kind: "organization"; org: string };

/** A public key used to encrypt a secret before it is sent. */
export interface GitHubPublicKey {
	/** The key's id, sent back with the encrypted secret. */
	key_id: string;
	/** The Base64-encoded public key. */
	key: string;
}

interface SecretsListResponse {
	total_count: number;
	secrets: Array<{ name: string }>;
}

/** Who can read an organization secret: every repository, every private one, or the ones listed. */
export type OrgSecretVisibility = "all" | "private" | "selected";

/** An organization secret as the list returns it: its name and who can read it (never its value). */
export interface OrgSecretInfo {
	/** The secret's name. */
	name: string;
	/** Who can read it. */
	visibility: OrgSecretVisibility;
}

interface OrgSecretsListResponse {
	total_count: number;
	secrets: OrgSecretInfo[];
}

interface SelectedRepository {
	id: number;
	name: string;
}

interface SelectedReposResponse {
	total_count: number;
	repositories: SelectedRepository[];
}

function scopeBase(repo: string, scope: SecretScope): string {
	switch (scope.kind) {
		case "repo":
			return `${repoBase(repo)}/actions`;
		case "environment":
			return `${repoBase(repo)}/environments/${scope.name}`;
		case "organization":
			return `/orgs/${scope.org}/actions`;
	}
}

export function secrets(rest: RestClient) {
	/** The repositories that can read one organization secret of visibility `selected`, all pages, with their ids. */
	const readSelectedRepositories = (org: string, name: string): Promise<SelectedRepository[]> =>
		readAllPages<SelectedRepository>(async (query) => {
			const r = await rest.request<SelectedReposResponse>(
				`/orgs/${org}/actions/secrets/${name}/repositories?${query}`
			);
			return { items: r.repositories, total: r.total_count };
		});

	return {
		/** Every secret name in the scope, all pages: GitHub lists 30 by default and at most 100 a page. */
		listSecrets: (repo: string, scope: SecretScope): Promise<string[]> =>
			readAllPages<{ name: string }>(async (query) => {
				const r = await rest.request<SecretsListResponse>(`${scopeBase(repo, scope)}/secrets?${query}`);
				return { items: r.secrets, total: r.total_count };
			}).then((all) => all.map((s) => s.name)),

		/** The organization's secrets with their visibility, names only, all pages. */
		listOrgSecretInfo: (org: string): Promise<OrgSecretInfo[]> =>
			readAllPages<OrgSecretInfo>(async (query) => {
				const r = await rest.request<OrgSecretsListResponse>(`/orgs/${org}/actions/secrets?${query}`);
				return { items: r.secrets, total: r.total_count };
			}).then((all) => all.map((s) => ({ name: s.name, visibility: s.visibility }))),

		/** The names of the repositories that can read one organization secret of visibility `selected`, all pages. */
		listSelectedRepositories: (org: string, name: string): Promise<string[]> =>
			readSelectedRepositories(org, name).then((all) => all.map((repo) => repo.name)),

		/**
		 * Let one more repository read an organization secret of visibility `selected`. Idempotent, and no value is read
		 * or written. It sets the whole list of readers (`PUT .../repositories` with `selected_repository_ids`, what
		 * `putSecret` also sends) and not the add-one endpoint (`PUT .../repositories/{id}`), which GitHub answers 403 for a
		 * fine-grained token that holds Organization secrets write.
		 */
		addSelectedRepository: async (org: string, name: string, repoId: number): Promise<void> => {
			const ids = (await readSelectedRepositories(org, name)).map((repo) => repo.id);
			await rest.request<void>(`/orgs/${org}/actions/secrets/${name}/repositories`, {
				method: "PUT",
				body: { selected_repository_ids: [...new Set([...ids, repoId])] },
				expectNoContent: true,
			});
		},

		getPublicKey: (repo: string, scope: SecretScope): Promise<GitHubPublicKey> =>
			rest.request<GitHubPublicKey>(`${scopeBase(repo, scope)}/secrets/public-key`),

		putSecret: (repo: string, scope: SecretScope, name: string, body: Record<string, unknown>): Promise<void> =>
			rest.request<void>(`${scopeBase(repo, scope)}/secrets/${name}`, {
				method: "PUT",
				body,
				expectNoContent: true,
			}),

		deleteSecret: (repo: string, scope: SecretScope, name: string): Promise<void> =>
			rest.request<void>(`${scopeBase(repo, scope)}/secrets/${name}`, {
				method: "DELETE",
				expectNoContent: true,
			}),
	};
}
