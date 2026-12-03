import type { CheckRow } from "@theholocron/kyber/ui";

import type { DoctorEnvironment } from "./doctor-secrets.type.js";

/**
 * Why `doctor secrets` has nothing to compare for an environment, in one place. `test` has no layer; `preview` and
 * `agent` are compared with the other layers by `--shared` (no secret may be a copy of another layer's) and have no
 * names matrix of their own (`holocron doctor agent` checks the agent layer, spec `tech-agent-secrets`).
 */
const NOT_CHECKED: Partial<Record<DoctorEnvironment, string>> = {
	test: "has no layer (tests use fakes and read none)",
	preview: "is compared with the other layers by --shared, and has no names matrix of its own",
	agent: "is compared with the other layers by --shared, and checked by `holocron doctor agent`",
};

/**
 * The skipped row for an environment `doctor secrets` does not compare, naming the environment and the reason.
 *
 * @param env - The environment asked for with `--env`.
 * @returns The row, or `undefined` for the environments that have rows of their own (`local`, `dev`, `ci`, `prod`).
 */
export function environmentSkipRow(env: DoctorEnvironment): CheckRow | undefined {
	const reason = NOT_CHECKED[env];
	if (reason === undefined) return undefined;
	return { id: `env-${env}`, title: `${env} environment`, status: "skip", detail: `${env}: ${reason}`, problems: [] };
}
