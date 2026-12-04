import { ProviderApiError, type SourceFile } from "@theholocron/cli";
import type { GitHubClient } from "@theholocron/github-client";

/** Reads one file; `null` when it does not exist. `version` is the blob sha `writeFile` needs to replace exactly this one. */
/** A fine-grained token only reaches the repositories and permissions it was given; say which one is missing. */
function noAccess(repo: string, action: "read" | "write", cause: unknown): Error {
	return new Error(
		`the token cannot ${action} files in ${repo} (403): give the user-sync token (HOLOCRON_USER_SYNC_TOKEN, or holocron new token github.user-sync) access to that repository with Contents: ${action === "read" ? "read" : "read and write"}`,
		{ cause }
	);
}

export async function readRepoFile(client: GitHubClient, repo: string, path: string): Promise<SourceFile | null> {
	try {
		const file = await client.git.getContents(repo, path);
		if (file.encoding !== "base64") throw new Error(`${repo}/${path}: unexpected encoding \`${file.encoding}\``);
		return { content: Buffer.from(file.content, "base64").toString("utf-8"), version: file.sha };
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 403) throw noAccess(repo, "read", err);
		if (!(err instanceof ProviderApiError && err.status === 404)) throw err;
	}
	// GitHub answers 404 both for a file that is not there and for a private repo the token cannot see. Only the
	// first is "no file yet"; the second must not look like an empty one, or a sync would quietly do nothing.
	try {
		await client.repos.getRepo(repo);
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 404) {
			throw new Error(`${repo} was not found: it does not exist, or the token cannot see it`, { cause: err });
		}
		throw err;
	}
	return null;
}

/** Creates or replaces one file in a commit; GitHub refuses (409) a `version` that has since changed. */
export async function writeRepoFile(
	client: GitHubClient,
	repo: string,
	path: string,
	content: string,
	opts: { message: string; version?: string }
): Promise<void> {
	try {
		await client.git.putContents(repo, path, {
			message: opts.message,
			content,
			...(opts.version ? { sha: opts.version } : {}),
		});
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 403) throw noAccess(repo, "write", err);
		throw err;
	}
}

/** The default branch's commit and tree, read from the branch the repository names. */
async function defaultHead(client: GitHubClient, repo: string): Promise<{ commit: string; tree: string }> {
	const { default_branch } = await client.repos.getRepo(repo);
	const ref = await client.git.getRef(repo, default_branch);
	const commit = await client.git.getCommit(repo, ref.object.sha);
	return { commit: commit.sha, tree: commit.tree.sha };
}

/** Every file (not folder) on the default branch, as a path from the repository root, sorted. Throws when GitHub cut the tree short. */
export async function listRepoFiles(client: GitHubClient, repo: string): Promise<string[]> {
	let head: { commit: string; tree: string };
	try {
		head = await defaultHead(client, repo);
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 404) {
			throw new Error(`${repo} was not found: it does not exist, or the token cannot see it`, { cause: err });
		}
		throw err;
	}
	const tree = await client.git.getTree(repo, head.tree, true);
	if (tree.truncated) throw new Error(`${repo}: the file list is too large for GitHub to return whole`);
	return tree.tree
		.filter((item) => item.type === "blob")
		.map((item) => item.path)
		.sort();
}

/** Removes one file in a commit on the default branch; a file that is already gone is what was asked for. */
export async function deleteRepoFile(
	client: GitHubClient,
	repo: string,
	path: string,
	opts: { message: string }
): Promise<void> {
	const file = await readRepoFile(client, repo, path);
	if (!file) return;
	try {
		await client.git.deleteContents(repo, path, { message: opts.message, sha: file.version });
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 403) throw noAccess(repo, "write", err);
		throw err;
	}
}

/**
 * The commit a tag reference ends at. A lightweight tag points at the commit; an annotated one points at a tag object
 * (which can point at another), so its SHA is never the commit's and has to be followed.
 */
async function tagCommit(
	client: GitHubClient,
	repo: string,
	ref: { object: { sha: string; type?: string } }
): Promise<string> {
	let object = ref.object;
	while (object.type === "tag") object = (await client.git.getTag(repo, object.sha)).object;
	return object.sha;
}

/**
 * Tags the default branch's head `tag`. A tag already there at the same content (the same commit, or another commit
 * with the same tree) is left alone and answers `false`; one at other content throws, because a version tag is never
 * moved. `true` when it made the tag.
 */
export async function ensureRepoTag(client: GitHubClient, repo: string, tag: string): Promise<boolean> {
	const head = await defaultHead(client, repo);
	let existing;
	try {
		existing = await client.git.getTagRef(repo, tag);
	} catch (err) {
		if (!(err instanceof ProviderApiError && err.status === 404)) throw err;
	}
	if (!existing) {
		await client.git.createRef(repo, `refs/tags/${tag}`, head.commit);
		return true;
	}
	const target = await tagCommit(client, repo, existing);
	if (target === head.commit) return false;
	const tagged = await client.git.getCommit(repo, target);
	if (tagged.tree.sha === head.tree) return false;
	throw new Error(`${repo} already has the tag ${tag} at other content: bump the version instead of moving the tag`);
}

/**
 * Points `tag`, a tag that moves (a major tag such as `templates-v1`), at the default branch's head: made when it is
 * missing, moved when it is elsewhere. `true` when it made or moved the tag, `false` when it was already at the head.
 */
export async function moveRepoTag(client: GitHubClient, repo: string, tag: string): Promise<boolean> {
	const head = await defaultHead(client, repo);
	let existing;
	try {
		existing = await client.git.getTagRef(repo, tag);
	} catch (err) {
		if (!(err instanceof ProviderApiError && err.status === 404)) throw err;
	}
	if (!existing) {
		await client.git.createRef(repo, `refs/tags/${tag}`, head.commit);
		return true;
	}
	if ((await tagCommit(client, repo, existing)) === head.commit) return false;
	await client.git.updateRef(repo, `tags/${tag}`, head.commit, true);
	return true;
}
