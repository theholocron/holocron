// The `test:unit` and `test:visual` tasks of `holocron.config.ts`, with what the UI folders (`components/`, `icons/`,
// `adapters/` and the design tokens in `themes/`) add to them. Kept here so the config stays an index (#1806). The
// config imports this file by name; it is not an area.

/**
 * The folders whose pull requests run the browser jobs (Storybook, Cypress, Chromatic). A change that touches none of
 * them never waits for a browser. The design tokens are the part of `themes/` the UI depends on; the docs theme is not.
 */
const uiPaths = ["components/", "icons/", "adapters/", "themes/design-tokens/"];

/**
 * One Chromatic project per component package. Each `tokenName` is read from the Actions secret
 * `HOLOCRON_CHROMATIC_PROJECT_TOKEN_<tokenName>` (`secret`), which a maintainer sets (never written here); a project with no secret is
 * skipped. Each package's own `chromatic.config.json` holds its `projectId`.
 */
const chromaticProjects = ["bootstrap", "display", "forms", "interaction", "page"].map((name) => ({
	tokenName: name.toUpperCase(),
	secret: `HOLOCRON_CHROMATIC_PROJECT_TOKEN_${name.toUpperCase()}`,
	workingDir: `components/${name}`,
	// TurboSnap (`only-changed` below) traces a change to the stories that import it. The components import the other
	// workspace packages from their built `dist/` (not in the diff), so a change there is not traced: it snapshots
	// every story instead.
	externals: ["adapters/**", "icons/**", "themes/design-tokens/**", "utils/**"],
}));

/**
 * `test:unit` (a required check) with the browser jobs for the UI folders, and `test:visual` (not required: its
 * Chromatic statuses are not in `extraRequiredChecks` until the project tokens exist). `uploads` is the workspace's
 * Codecov flags, built by the config.
 */
export default function testTasks(uploads: unknown) {
	return [
		{
			name: "test:unit",
			required: true,
			with: {
				affected: true,
				uploads,
				// The UI packages' tests run in a browser, so they are the Storybook job's (`pnpm test:storybook`), and the
				// Cypress specs run against the dev apps they start (`components/cypress.config.ts`). Both are path-filtered.
				"run-storybook": true,
				"run-user-flow": true,
				"user-flow-start": "pnpm dev:components",
				"wait-on-url":
					"http://localhost:3000,http://localhost:5174,http://localhost:5175,http://localhost:5176",
				"cypress-project": "components",
				paths: uiPaths,
			},
		},
		{
			name: "test:visual",
			with: {
				"chromatic-projects": chromaticProjects,
				paths: uiPaths,
				"skip-without-token": true,
				// Chromatic's free plan is 5,000 snapshots a month: only the stories a change reaches, and nothing for a
				// dependency bump (#3281).
				"only-changed": true,
				"skip-dependabot": true,
			},
		},
	];
}
