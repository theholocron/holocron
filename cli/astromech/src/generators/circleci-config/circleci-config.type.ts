/** What the CircleCI config needs from the checkout, beyond the manifest. */
export interface CircleciConfigOptions {
	/** The pnpm version to install (`10.34.4`, from `package.json`'s `packageManager`). Default: the latest. */
	pnpmVersion?: string;
}

/** The generated files of a repo that sets `ci.circleci`. */
export interface CircleciFiles {
	/** The text of `.circleci/config.yml`. */
	config: string;
	/** `side-by-side` only: the text of `.circleci/continue.yml`, which the config's setup job continues with. */
	continuation?: string;
}
