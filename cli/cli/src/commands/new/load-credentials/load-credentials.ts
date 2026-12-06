import { loadConfig } from "../../../config/index.js";
import { repoSlug as readRepoSlug } from "../../../credentials-environments/index.js";
import { PluginLoader } from "../../../plugin/index.js";
import { resolveOrg } from "../../resolve-org/index.js";
import { credentialsOnlyConfig } from "../credentials-only-config/index.js";
import type { LoadCredentialsInput, LoadedCredentials } from "./load-credentials.type.js";

/**
 * Loads the `credentials` providers of the repository `new repo` is run from (1Password), so a token held in
 * `<org/repo> - dev` or `- local` reaches the lookup that follows (#3061). `new repo` runs in no repository of its own,
 * so nothing else loads them. A folder with no config, or a provider that cannot be read, is not an error here: the
 * environment, a `.env` and the keyring still answer, and the caller names what is missing.
 *
 * @param input - The folder to read, and test seams.
 * @returns The `<org>/<repo>` the Environments are named after, when it can be told.
 */
export async function loadCredentials(input: LoadCredentialsInput): Promise<LoadedCredentials> {
	const slug = await (input.repoSlug ?? readRepoSlug)(input.dir).catch(() => undefined);
	try {
		const { resolved } = await (input.load ?? loadConfig)(input.dir);
		const loader = new PluginLoader(
			credentialsOnlyConfig(resolved),
			{ repoRoot: input.dir, org: resolveOrg({ org: input.org }, resolved) },
			input.importer
		);
		await loader.load();
	} catch {
		// No config here: the other places a token can be held are still tried.
	}
	return slug === undefined ? {} : { slug };
}
