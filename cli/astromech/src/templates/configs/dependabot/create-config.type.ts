/** One package Dependabot must not raise version updates for. */
export interface DependabotIgnore {
	/** The exact package name. */
	name: string;
	/** Versions to skip (Dependabot's `versions:` syntax, such as `"4.0.3"` or `">=4"`); none ignores every update of the package. */
	versions?: readonly string[];
}

/** What varies in the generated `.github/dependabot.yml`; the rest of the file is the same for every repo. */
export interface DependabotConfigOptions {
	/**
	 * Packages Dependabot must not raise version updates for. A string, or an entry with no `versions`, becomes a
	 * name-only `ignore` entry on the npm ecosystem; an entry with `versions` also writes a `versions:` list. A name-only
	 * entry for a package wins over a versioned one, and versions for the same package are merged. Security updates are
	 * not affected by a name-only entry: for those, Dependabot only honours an `ignore` entry that lists `versions`.
	 */
	ignore?: readonly (string | DependabotIgnore)[];

	/**
	 * Directories, besides `.github/workflows` (`/`), whose workflow and action files the github-actions ecosystem
	 * watches: the sources a repo generates its workflows from. Dependabot does not bump those otherwise, so
	 * `probe generated check` fails on the difference. Globs are allowed.
	 */
	sources?: readonly string[];
}
