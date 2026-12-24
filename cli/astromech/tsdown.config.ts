import { transformTemplate } from "@theholocron/rollup-plugin-transform-template";
import { library } from "@theholocron/tsdown-config/presets/library";

// The inlined reusable workflows are most of the bundle (about 513 KB), so each input a workflow gains counts toward the
// default 512 KB limit. 580 KB still catches a dependency that fails to externalize (it adds megabytes).
const MAX_BUNDLE_BYTES = 580_000;

export default library(
	{
		// The reusable workflows and actions are inlined: `@theholocron/ci` is private and never published, and `dist/` carries
		// exactly the text it was built and tested with. Every other bare import stays external.
		deps: {
			neverBundle: (id: string) => /^[^./]/.test(id) && !/^@theholocron\/ci(?:\/|$)/.test(id),
			alwaysBundle: [/^@theholocron\/ci(?:\/|$)/],
		},
		entry: [
			"src/index.ts",
			"src/config/index.ts",
			"src/lint/index.ts",
			"src/repo-validation/index.ts",
			"src/upgrade/index.ts",
		],
		plugins: [transformTemplate({ dirs: ["/src/templates/configs/"] })],
	},
	{ maxBundleBytes: MAX_BUNDLE_BYTES }
);
