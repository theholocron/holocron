import type { RestClient } from "../utils.js";

/** An environment a variable applies to. */
export type VercelEnvTarget = "production" | "preview" | "development";

/**
 * How Vercel stores a variable. `encrypted` can be read back from the dashboard and the API; `sensitive` is write-only
 * and Vercel allows it only for `production` and `preview`.
 */
export type VercelEnvType = "encrypted" | "sensitive";

/** An environment variable on a project, as the API lists it. */
export interface VercelEnvVar {
	/** The variable's id. */
	id: string;
	/** The variable's name. */
	key: string;
	/** The environments the variable applies to. */
	target: VercelEnvTarget[];
	/**
	 * The git branch a `preview` variable is scoped to: only deployments of that branch get it. `null` or absent means
	 * the variable applies to every branch of its targets.
	 */
	gitBranch?: string | null;
}

/** The response of `env.list()`. */
export interface VercelEnvVarsResponse {
	/** The project's environment variables. */
	envs: VercelEnvVar[];
}

export function env(rest: RestClient) {
	const list = (projectId: string): Promise<VercelEnvVarsResponse> =>
		rest.request<VercelEnvVarsResponse>(`/v9/projects/${encodeURIComponent(projectId)}/env`);
	/** The `preview` variable `name` scoped to exactly `gitBranch`, if the project has one. */
	const findBranchVar = async (
		projectId: string,
		name: string,
		gitBranch: string
	): Promise<VercelEnvVar | undefined> =>
		(await list(projectId)).envs.find(
			(e) => e.key === name && e.gitBranch === gitBranch && e.target.includes("preview")
		);
	const changeBranchVar = (projectId: string, id: string, value: string): Promise<VercelEnvVar> =>
		rest.request<VercelEnvVar>(`/v9/projects/${encodeURIComponent(projectId)}/env/${encodeURIComponent(id)}`, {
			method: "PATCH",
			body: { value, type: "encrypted" },
		});
	return {
		list,

		/**
		 * Sets the `preview` variable `name` for one git branch only (`gitBranch`), so just that branch's deployments get
		 * it and the project's other `preview` values are untouched. Probe-then-act: an existing variable for the
		 * branch has its value changed (`PATCH`), otherwise one is made (`POST`); a `409` from a variable made between
		 * the two (a second push racing the first) is read again and changed, never an error. It is `encrypted`, since
		 * a `NEXT_PUBLIC_` value is baked into the build and `sensitive` cannot be read back.
		 */
		setBranch: async (projectId: string, name: string, value: string, gitBranch: string): Promise<VercelEnvVar> => {
			const existing = await findBranchVar(projectId, name, gitBranch);
			if (existing) return changeBranchVar(projectId, existing.id, value);
			try {
				return await rest.request<VercelEnvVar>(`/v10/projects/${encodeURIComponent(projectId)}/env`, {
					method: "POST",
					body: { key: name, value, target: ["preview"], gitBranch, type: "encrypted" },
				});
			} catch (err) {
				if ((err as { status?: number }).status !== 409) throw err;
				const raced = await findBranchVar(projectId, name, gitBranch);
				if (!raced) throw err;
				return changeBranchVar(projectId, raced.id, value);
			}
		},

		/**
		 * Removes the `preview` variable `name` scoped to `gitBranch`. Resolves `true` when one was removed and `false`
		 * when there was none, or it was gone between the read and the delete (`404`), so a second run is a no-op.
		 */
		removeBranch: async (projectId: string, name: string, gitBranch: string): Promise<boolean> => {
			const existing = await findBranchVar(projectId, name, gitBranch);
			if (!existing) return false;
			try {
				await rest.request<void>(
					`/v9/projects/${encodeURIComponent(projectId)}/env/${encodeURIComponent(existing.id)}`,
					{ method: "DELETE" }
				);
				return true;
			} catch (err) {
				if ((err as { status?: number }).status === 404) return false;
				throw err;
			}
		},

		set: (
			projectId: string,
			target: VercelEnvTarget,
			name: string,
			value: string,
			type: VercelEnvType = "encrypted"
		): Promise<VercelEnvVar> =>
			rest.request<VercelEnvVar>(`/v10/projects/${encodeURIComponent(projectId)}/env`, {
				method: "POST",
				query: { upsert: "true" },
				body: {
					key: name,
					value,
					target: [target],
					type,
				},
			}),
	};
}
