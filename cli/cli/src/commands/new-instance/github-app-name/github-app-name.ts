/** GitHub's limit on an App's name. */
const MAX_LENGTH = 34;

/**
 * The name `holocron new instance` gives the instance's GitHub App: the organization and the `githubApps` entry's name,
 * lower case, in one slug (`theholocron` and `Sentinel - preview` make `theholocron-sentinel-preview`). The config has
 * no field for an App's name (the manifest flow takes it as a flag), and an App's name must be unique across all of GitHub
 * and at most 34 characters, so the name is derived and deterministic: the same entry always gives the same name, and
 * the org prefix keeps it from colliding with another account's. It matters only the first time: once the Environment
 * holds the App's id the command never makes the App again.
 *
 * @param org - The organization, when there is one.
 * @param entryName - The `githubApps` entry's `name`.
 */
export function githubAppName(org: string | undefined, entryName: string): string {
	const slug = `${org ?? ""} ${entryName}`
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+/, "")
		.slice(0, MAX_LENGTH)
		.replace(/-+$/, "");
	return slug || "holocron-app";
}
