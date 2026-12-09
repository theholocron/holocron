/** What the CircleCI config needs from the checkout, beyond the manifest. */
export interface CircleciConfigOptions {
	/** The pnpm version to install (`10.34.4`, from `package.json`'s `packageManager`). Default: the latest. */
	pnpmVersion?: string;
}
