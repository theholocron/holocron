import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * `<tool> --write`/`<tool>` alone falls back to the tool's own auto-discovery
 * of a local config file — unchanged from today, safe when a consuming repo
 * hasn't adopted the shared `@theholocron/*-config` packages (or predates
 * this fix). When the shared package *is* installed, point `--config`
 * straight at its built entry point instead of relying on a local
 * `prettier.config.ts`/`eslint.config.ts` that may no longer exist (epic
 * #672 Phase 5, theholocron/holocron#680) — same requirement astromech's
 * `resolveToolConfig()` already established for `holocron run <task>`
 * (theholocron/holocron#676/#749) and `.husky/commit-msg`'s commitlint
 * invocation.
 *
 * Resolved to an ABSOLUTE path, not left relative — lint-staged spawns each
 * command in a context where a relative path silently fails to resolve
 * (confirmed: `--config node_modules/@theholocron/prettier-config/dist/index.js`
 * resolved correctly under a plain manual shell invocation from the repo
 * root, but silently missed under lint-staged itself, falling back to
 * prettier's built-in printWidth 80 instead of the shared config's 120 —
 * found via theholocron/clients#348, where a lint-staged-driven commit
 * produced different line-wrapping than the identical command run by hand).
 * An absolute path removes any dependency on the spawned process's cwd.
 */
function resolveConfig(relativePath: string): string | null {
	const absolute = resolve(process.cwd(), relativePath);
	return existsSync(absolute) ? absolute : null;
}

const prettierConfig = resolveConfig("node_modules/@theholocron/prettier-config/dist/index.js");
const eslintConfig = resolveConfig("node_modules/@theholocron/eslint-config/dist/bundles/library.js");

const prettierWrite = prettierConfig ? `prettier --config ${prettierConfig} --write` : "prettier --write";
/**
 * A repo's own `eslint.config.*` at the root wins over the shared bundle: it is the config CI lints with, and it carries
 * what is specific to the repo (per-package overrides, ignores). Linting staged files with the bare bundle instead made
 * a commit fail on a file that passes in CI, and left the type-aware rules (holocron#851) without the repo's own setup.
 */
const LOCAL_ESLINT_CONFIGS = [
	"eslint.config.ts",
	"eslint.config.mts",
	"eslint.config.js",
	"eslint.config.mjs",
	"eslint.config.cjs",
];
const hasLocalEslintConfig = LOCAL_ESLINT_CONFIGS.some((name) => existsSync(resolve(process.cwd(), name)));
/**
 * A template under `templates/` ships its own `eslint.config.*` and is not a package of this repo, so its dependencies
 * are not installed here. ESLint 10 lints a file with the nearest config, which for those files is the template's own
 * type-aware one, and it reports every import of an uninstalled package as unsafe `any`; stylelint is not installed
 * here either (Sentinel runs the checks that come with it). CI does not lint templates (the root config ignores
 * `templates/*`). These flags keep a staged template file out of the local lint the same way; Prettier still formats it
 * and Sentinel's checks still read it. Harmless in a repo with no `templates/` folder.
 */
const IGNORE_TEMPLATES = "--ignore-pattern 'templates/**'";
const eslint = `${
	!hasLocalEslintConfig && eslintConfig ? `eslint --config ${eslintConfig}` : "eslint"
} --no-warn-ignored ${IGNORE_TEMPLATES}`;
/*
 * Stylelint is a command lint-staged would spawn even when every staged file is a template's, and it is not installed
 * in a clone that has only the shared config. So the keys below leave the repository-root `templates/` out in the glob
 * itself (`{*.css, !(templates)/**\/*.css}`: a root-level file, or one whose first directory is not `templates`), which
 * lets lint-staged pass the files itself, with no shell and no command string built from a file name, and runs nothing
 * when only template files are staged. A `templates` directory deeper in the tree is still linted.
 */
/**
 * @see https://github.com/lint-staged/lint-staged?tab=readme-ov-file#configuration
 */
const config = {
	/** Fixes staged CSS files with `stylelint --fix`. */
	"{*.css,!(templates)/**/*.css}": "stylelint --fix",
	/** Formats staged JavaScript files with Prettier, then lints them with ESLint. */
	"*.{js,jsx}": [prettierWrite, eslint],
	/** Formats staged Markdown files with Prettier. */
	"*.md": [prettierWrite],
	/** Formats staged MDX files with Prettier. */
	"*.mdx": [prettierWrite],
	/** Fixes staged SCSS files with `stylelint --syntax=scss --fix`. */
	"{*.scss,!(templates)/**/*.scss}": "stylelint --syntax=scss --fix",
	/** Formats staged TypeScript files with Prettier, then lints them with ESLint. */
	"*.{ts,tsx}": [prettierWrite, eslint],
	/** Sorts the keys of a staged `package.json` with `sort-package-json`. */
	"package.json": "sort-package-json",
};

export default config;
