import type { CoverageStatusContext, CoverageStatusInput } from "@theholocron/cli";

import { type DeclaredStatus, declaredStatuses } from "./declared-statuses.js";

/** The flag whose statuses are the doc-comment gate (`repoValidation.docsCoverage`); the name `codecov.yml` gives it. */
export const DOCUMENTATION_FLAG = "documentation";

/** The context a block of `coverage.status.<kind>` posts as, and whether it may gate: `default` is the bare context. */
function contextOf(kind: "project" | "patch", block: DeclaredStatus): CoverageStatusContext {
	if (block.name === "default") return { name: `codecov/${kind}`, required: !block.informational };
	return { name: `codecov/${kind}/${block.name}`, required: false };
}

/** The contexts `codecov.yml` declares for one kind; Codecov's default status when the file does not mention it. */
function contextsOfKind(
	kind: "project" | "patch",
	declared: DeclaredStatus[] | "off" | undefined
): CoverageStatusContext[] {
	if (declared === undefined) return [{ name: `codecov/${kind}`, required: true }];
	if (declared === "off") return [];
	return declared.map((block) => contextOf(kind, block));
}

/**
 * The commit statuses Codecov posts for a repository, by name, sorted. Without a `codecov.yml` (or with one that declares
 * no `project` or `patch` status), `codecov/project` and `codecov/patch` count the tests and are required. With one, the
 * contexts are the ones it declares: `default` is the bare context, a named block is `codecov/<kind>/<name>` and never
 * gates, an `informational: true` block never gates and `off` posts nothing, so a repo is never made to wait on a status
 * that cannot post (#3331). Each component posts an informational `codecov/patch/<component>`. With the documentation
 * flag on (`warn` or `required`), `codecov/patch/documentation` and `codecov/project/documentation` exist, and only the
 * patch one gates, and only when the mode is `required`. `requiredStatuses`, when given, replaces which contexts gate:
 * exactly those, and a name it lists that the rest does not know is added. Pure: it reads neither Codecov nor the disk.
 */
export function statusContexts(input: CoverageStatusInput, requiredStatuses?: string[]): CoverageStatusContext[] {
	const declared = input.codecovYml === undefined ? undefined : declaredStatuses(input.codecovYml);
	const contexts: CoverageStatusContext[] = [
		...contextsOfKind("patch", declared?.patch),
		...contextsOfKind("project", declared?.project),
		...[...new Set(input.components)].map((component) => ({ name: `codecov/patch/${component}`, required: false })),
	];
	if (input.documentation !== "off") {
		contexts.push(
			{ name: `codecov/patch/${DOCUMENTATION_FLAG}`, required: input.documentation === "required" },
			{ name: `codecov/project/${DOCUMENTATION_FLAG}`, required: false }
		);
	}
	const byName = new Map<string, CoverageStatusContext>();
	for (const context of contexts) byName.set(context.name, context);
	if (requiredStatuses !== undefined) {
		for (const name of requiredStatuses) if (!byName.has(name)) byName.set(name, { name, required: true });
		for (const context of byName.values()) context.required = requiredStatuses.includes(context.name);
	}
	return [...byName.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
}
