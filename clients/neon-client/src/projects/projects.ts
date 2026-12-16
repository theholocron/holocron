import type { RestClient } from "../utils.js";

/** A Neon project, as the list call returns it; only the fields the plugin reads. */
export interface NeonProject {
	/** The project id. */
	id: string;
	/** The project name. */
	name?: string;
	/** The id of the organization the project belongs to, when it belongs to one. */
	org_id?: string;
}

/** The response of listing projects. */
export interface NeonProjectsResponse {
	/** The projects the key can see. */
	projects: NeonProject[];
}

export function projects(rest: RestClient) {
	return {
		/** Reads one project (`GET /projects/{id}`), the call a project-scoped key can make on its own project. */
		get: (projectId: string): Promise<{ project: NeonProject }> =>
			rest.request<{ project: NeonProject }>(`/projects/${encodeURIComponent(projectId)}`),

		/**
		 * Lists the projects the key can see (`GET /projects`). An organization API key needs no `org_id`: Neon infers
		 * the organization from the key. A personal key that belongs to an organization must pass `org_id`.
		 */
		list: (params: { limit?: number; org_id?: string } = {}): Promise<NeonProjectsResponse> => {
			const query = new URLSearchParams();
			if (params.limit !== undefined) query.set("limit", String(params.limit));
			if (params.org_id !== undefined) query.set("org_id", params.org_id);
			const qs = query.toString();
			return rest.request<NeonProjectsResponse>(`/projects${qs ? `?${qs}` : ""}`);
		},
	};
}
