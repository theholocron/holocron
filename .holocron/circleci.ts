import type { CiConfig } from "@theholocron/astromech/config";

// CircleCI (spec `tech-circleci-ci-provider`, #3176) runs `typecheck`, `build` and `test:unit` in shadow beside
// Actions: it posts no required check, and it does nothing until `holocron update ci --shadow on`. The same file is the
// outage cutover (`holocron cutover ci --to circleci`), which runs `tasks` and posts their checks. `lint:data` and
// `scan:secrets` are left out of `tasks` on purpose: the image has no yamllint or gitleaks, and `holocron run` passes
// when a linter is missing, so they would post a green check having checked nothing.
// The import is type-only on purpose: Sentinel evaluates this file from the default branch.
export default {
	mode: "side-by-side",
	// `medium` (4 GB) runs out of memory: `typecheck` was killed (137) and `build` stopped responding (#3187).
	resourceClass: "large",
	report: false,
	shadowTasks: ["typecheck", "build", "test:unit"],
	tasks: [
		"typecheck",
		"lint:code",
		"format",
		"validate:deps",
		"validate:generated",
		"test:unit",
		"build",
		"lint:unused",
	],
	// What `ci/actions/setup` does for Actions: this repo's own CLI is built before anything can run it.
	// TEMPORARY (#3189): fails every CircleCI job on purpose. Remove before the merge.
	prepare: ["pnpm build", "pnpm install --frozen-lockfile", "false"],
} satisfies CiConfig["circleci"];
