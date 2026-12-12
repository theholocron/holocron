import { resolveRepoIdentity } from "../resolve-repo-identity.js";
import type { RunPublishInput } from "../run-publish/index.js";

/**
 * The `owner/repo` a `--sync-trust` run binds Trusted Publisher entries to when `--repo` is not given: the repository
 * the command runs in, read from the working directory's git remote. `undefined` when the remote cannot be read, so the
 * caller stops and asks for `--repo` instead of binding every package to some other repository.
 */
export async function resolveSyncTrustRepo(
	cwd: string,
	exec: NonNullable<RunPublishInput["exec"]>
): Promise<string | undefined> {
	const { owner, repo } = await resolveRepoIdentity(cwd, exec);
	return owner === "unknown" || repo === "unknown" ? undefined : `${owner}/${repo}`;
}
