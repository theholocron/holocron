import { apiKeys } from "./api-keys/api-keys.js";
import { branches } from "./branches/branches.js";
import { connection } from "./connection/connection.js";
import { databases } from "./databases/databases.js";
import { projects } from "./projects/projects.js";
import { users } from "./users/users.js";
import { createNeonRestClient, type NeonClientOptions } from "./utils.js";

export type { NeonApiKeyCreated } from "./api-keys/api-keys.js";
export type {
	CreateNeonBranchInput,
	NeonBranch,
	NeonBranchesResponse,
	NeonBranchResponse,
} from "./branches/branches.js";
export type { NeonConnectionUriParams, NeonConnectionUriResponse } from "./connection/connection.js";
export type { NeonDatabase, NeonDatabasesResponse } from "./databases/databases.js";
export type { NeonProject, NeonProjectsResponse } from "./projects/projects.js";
export type { NeonMe } from "./users/users.js";
export type { NeonClientOptions } from "./utils.js";

/** Creates a Neon API client with `branches`, `connection`, `databases` and `users` groups, all sharing one REST client. */
export function createNeonClient(opts: NeonClientOptions) {
	const rest = createNeonRestClient(opts);
	return {
		apiKeys: apiKeys(rest),
		branches: branches(rest),
		connection: connection(rest),
		databases: databases(rest),
		projects: projects(rest),
		users: users(rest),
	};
}

/** The client `createNeonClient` returns. */
export type NeonClient = ReturnType<typeof createNeonClient>;
