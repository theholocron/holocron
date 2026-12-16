import type { CiConfig } from "@theholocron/astromech/config";

// CircleCI (spec `tech-circleci-ci-provider`, #3176, #3193). One small job decides what CircleCI is doing and names it:
// not running (the default), running as backup (`holocron update ci --backup on`: `backupTasks` beside Actions, posting
// no required check) or running as primary (`holocron cutover ci --to circleci`: `tasks`, posting their checks).
// `lint:data` and `scan:secrets` are left out of `tasks` on purpose: the image has no yamllint or betterleaks, and
// `holocron run` passes when a linter is missing, so they would post a green check having checked nothing.
// The import is type-only on purpose: Sentinel evaluates this file from the default branch.
export default {
	mode: "side-by-side",
	// `medium` (4 GB) runs out of memory: `typecheck` was killed (137) and `build` stopped responding (#3187).
	resourceClass: "large",
	backupTasks: ["typecheck", "build", "test:unit"],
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
	prepare: ["pnpm build", "pnpm install --frozen-lockfile"],
} satisfies CiConfig["circleci"];
