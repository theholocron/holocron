import type { WithRunnerPlan } from "../registry.type.js";

/** The severities Spectral's `--fail-severity` takes. */
const SEVERITIES = ["error", "warn", "info", "hint"];

/** A value as one single-quoted shell word. */
function quote(value: string): string {
	return `'${value.replaceAll("'", `'\\''`)}'`;
}

/** A `with:` input as a string, `""` when it is absent or not a string. */
function text(inputs: Record<string, unknown>, key: string): string {
	const value = inputs[key];
	return typeof value === "string" ? value.trim() : "";
}

/**
 * The local run of `lint:openapi`, from the task's `with:` inputs: the `prepare` command (when there is one), then
 * `spectral lint --ruleset <ruleset> --fail-severity <severity> <spec>`, as one shell script. It is the command the
 * reusable workflow `ci/workflows/lint/openapi.yml` runs, so a pass here is a pass there. With no `spec` the task is not
 * configured for this repo and the plan says so (a skip, not a failure); an unusable input is `invalid`.
 *
 * `hasDefaultRuleset` is whether `.spectral.yaml` exists at the repo root: the ruleset when `ruleset` is not given. With
 * neither, Spectral's own `spectral:oas` ruleset is written to a temporary file, because the CLI has no flag for it.
 */
export function spectralPlan(inputs: Record<string, unknown>, hasDefaultRuleset: boolean): WithRunnerPlan {
	const spec = text(inputs, "spec");
	if (spec === "") return { status: "unconfigured", message: "no spec configured (the task's with: spec)" };

	const severity = text(inputs, "fail-severity") || "error";
	if (!SEVERITIES.includes(severity)) {
		return { status: "invalid", message: `fail-severity must be ${SEVERITIES.join(", ")}, not "${severity}"` };
	}

	const prepare = text(inputs, "prepare");
	const given = text(inputs, "ruleset");
	const ruleset = given !== "" ? given : hasDefaultRuleset ? ".spectral.yaml" : "";

	const lines = ["set -e"];
	if (prepare !== "") lines.push(prepare);
	lines.push(`[ -f ${quote(spec)} ] || { echo "the OpenAPI spec ${spec} does not exist" >&2; exit 1; }`);
	if (ruleset === "") {
		lines.push(
			'dir="$(mktemp -d)"',
			`printf 'extends: ["spectral:oas"]\\n' > "$dir/ruleset.yaml"`,
			`spectral lint --ruleset "$dir/ruleset.yaml" --fail-severity ${severity} ${quote(spec)}`
		);
	} else {
		lines.push(`spectral lint --ruleset ${quote(ruleset)} --fail-severity ${severity} ${quote(spec)}`);
	}
	return { status: "ready", tool: "spectral", script: lines.join("\n") };
}
