import type { TasksConfig } from "@theholocron/astromech/config";

import type { RepoConfig } from "../../config/index.js";

/** The parts of a config {@link configRequiredContexts} reads: a resolved config or the one Sentinel loads at a ref. */
export type ConfigRequiredContextsInput = TasksConfig & {
	/** `repo.requiredChecks`, when the repo writes the whole list down. */
	repo?: Pick<RepoConfig, "requiredChecks">;
};
