/** How a template type differs from the `node` pilot. Every field is optional: the default is the pilot's shape. */
export interface TemplateShapeOptions {
	/** The config file's format: `ts` (`holocron.config.ts`, the default) or `json` (`holocron.config.json`, for a repo with no `package.json`). */
	config?: "ts" | "json";
	/** Whether the template has a `package.json` (default `true`). `false` expects none and skips the `catalog:` and package-rename checks. */
	packageJson?: boolean;
	/** Paths, relative to the template, that must exist besides the config, `README.md`, `AGENTS.md` and `CLAUDE.md` (default none). */
	required?: string[];
	/** Paths `generateRepoFiles()` merges into rather than adds, besides `AGENTS.md`, `package.json`, `pnpm-workspace.yaml`, `.gitignore` and `.claude/settings.json` (default none). */
	merged?: string[];
	/** Paths that must not exist besides the lockfile, changelog, git directory, `.github`, `.husky`, and `codecov.yml` (default none; `fern/` is kept exactly when the config declares a wiki). */
	absent?: string[];
	/** The template repository's name, which `new repo` renames (default `<type>-template`). */
	slug?: string;
	/** Whether `test:unit` and `typecheck` run with `affected: true` (default `false`; the monorepo templates do). */
	affected?: boolean;
}
