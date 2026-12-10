import type { RestClient } from "../utils.js";

/** A project as `GET /project/{project-slug}` reports it. Only the fields Holocron reads are typed. */
export interface CircleciProject {
	/** The project's id, which the pipeline definition endpoints take. */
	id: string;
	/** The project's slug. */
	slug: string;
	/** The project's name. */
	name: string;
}

/** A pipeline definition of a project: which config file of which repository a pipeline runs. */
export interface CircleciPipelineDefinition {
	/** The definition's id, which `pipeline/run` takes. */
	id: string;
	/** The definition's name. */
	name?: string;
	/** Where its config is read from. */
	config_source?: {
		/** The integration, such as `github_app`. */
		provider?: string;
		/** The config file's path. */
		file_path?: string;
	};
}

/** The masked view of a project environment variable. */
export interface CircleciEnvVar {
	/** The variable's name. */
	name: string;
	/** `xxxx` and at most the last characters of the value. */
	value: string;
}

/** One page of `GET /project/{project-slug}/envvar`. */
interface EnvVarPage {
	/** The variables on this page. */
	items?: CircleciEnvVar[];
	/** The token of the next page, or `null` on the last. */
	next_page_token?: string | null;
}

/** The most pages a list reads, so an answer that never ends its list cannot loop it forever. */
const MAX_PAGES = 20;

/** The `projects` group of the CircleCI client: a project, its pipeline definitions and its environment variables. */
export function projects(rest: RestClient) {
	return {
		/** Read a project: `GET /project/{project-slug}`. */
		get: (slug: string): Promise<CircleciProject> => rest.request<CircleciProject>(`/project/${slug}`),
		/** List a project's pipeline definitions: `GET /projects/{project_id}/pipeline-definitions`. */
		pipelineDefinitions: async (projectId: string): Promise<CircleciPipelineDefinition[]> => {
			const body = await rest.request<{ items?: CircleciPipelineDefinition[] }>(
				`/projects/${encodeURIComponent(projectId)}/pipeline-definitions`
			);
			return body.items ?? [];
		},
		/** List the project's environment variables, values masked: `GET /project/{project-slug}/envvar`. */
		envVars: async (slug: string): Promise<CircleciEnvVar[]> => {
			const found: CircleciEnvVar[] = [];
			let token: string | null | undefined;
			for (let page = 0; page < MAX_PAGES; page++) {
				const body: EnvVarPage = await rest.request<EnvVarPage>(`/project/${slug}/envvar`, {
					...(token ? { query: { "page-token": token } } : {}),
				});
				found.push(...(body.items ?? []));
				token = body.next_page_token;
				if (!token) break;
			}
			return found;
		},
		/** Create a project environment variable, or replace its value: `POST /project/{project-slug}/envvar`. */
		createEnvVar: (slug: string, name: string, value: string): Promise<CircleciEnvVar> =>
			rest.request<CircleciEnvVar>(`/project/${slug}/envvar`, { method: "POST", body: { name, value } }),
		/** Delete a project environment variable: `DELETE /project/{project-slug}/envvar/{name}`. */
		deleteEnvVar: (slug: string, name: string): Promise<{ message: string }> =>
			rest.request<{ message: string }>(`/project/${slug}/envvar/${encodeURIComponent(name)}`, {
				method: "DELETE",
			}),
	};
}
