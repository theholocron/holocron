/** A public package a release published, as {@link releasedPackages} finds it. */
export interface ReleasedPackage {
	/** The package's name. */
	name: string;
	/** The version at the release's end. */
	version: string;
	/** The npm dist-tag it was published under: the prerelease identifier (`alpha`) or `latest`. */
	distTag: string;
}
