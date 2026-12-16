/**
 * `holocron sync templates` -- publish each `templates/<type>/` folder to `<org>/<type>-template` and tag that repo
 * `templates-v<version>` (spec `tech-template-repos`, rollout step 3, #2926).
 *
 * Each folder is compared with its repo's default branch by path, mode and git blob sha; only the difference is written
 * through the `source` capability, as ONE commit per template (files made or replaced, symlinks and the executable bit
 * included, and files removed when the repo has them and the folder no longer does), a fast-forward that is refused
 * when the branch moved since it was read. A source that opens and merges pull requests (GitHub) carries each commit on
 * a `sync/templates-v<version>` branch and merges that pull request at once, so a ruleset that refuses a direct commit
 * does not stop it (#2941); one the repo's checks hold stays open and is not tagged until a rerun after it merges. Then the repo is tagged with the `templates` group's version from `templates/package.json`, and the major tag (`templates-v1`) is moved
 * to the same commit, so a caller that follows it gets the newest minor. A rerun makes no commit, a version tag already
 * at the same content is left alone and a major tag already there stays. It never creates or deletes a repository: a missing template repo is a failing row.
 * One template failing does not stop the others. It writes, so it asks first; `--yes` skips the question and, without a
 * terminal, a run with neither `--yes` nor `--dry-run` refuses.
 */

import { join } from "node:path";

import { confirm } from "@inquirer/prompts";
import { HOLOCRON_REPO } from "@theholocron/astromech";
import { describeError, NonInteractiveError, statusRow, style } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { assertPluginsResolvable, PluginLoader, type Source } from "../../../plugin/index.js";
import { whyMissing } from "../../notifications-channel-add/index.js";
import { planTemplateSync, type TemplateSyncPlan } from "../plan-template-sync/index.js";
import { templateFiles } from "../template-files/index.js";
import { templateFolders } from "../template-folders/index.js";
import { templatesVersion } from "../templates-version/index.js";
import type { RunSyncTemplatesInput, SyncTemplatesReport, TemplateSyncResult } from "./run-sync-templates.type.js";

interface Planned {
	name: string;
	repo: string;
	/** The commit the plan was read at, so the commit is refused when the branch has moved. */
	base: string;
	/** The default branch the plan was read from, the base of the pull request. */
	branch: string;
	plan: TemplateSyncPlan;
}

const counts = (p: TemplateSyncPlan): string =>
	`${p.create.length} to create, ${p.update.length} to replace, ${p.remove.length} to remove${
		p.modes.length > 0
			? ` (modes: ${p.modes.map((m) => `${m.path} ${m.from ?? "new"} -> ${m.to}`).join(", ")})`
			: ""
	}`;

export async function runSyncTemplates(input: RunSyncTemplatesInput): Promise<SyncTemplatesReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const row = (status: "ok" | "skip" | "fail", ...parts: string[]) =>
		print(statusRow(status, ["sync templates", ...parts]));
	const summary = (templates: TemplateSyncResult[]) => {
		const n = (s: string) => templates.filter((t) => t.status === s).length;
		print("");
		print(style.header(`${n("ok")} ok, ${n("fail")} fail, ${n("skip")} skipped`));
	};
	const stop = (status: "fail" | "skip", reason: string): SyncTemplatesReport => {
		row(status, reason);
		return { status, reason, templates: [] };
	};
	const dryRun = Boolean(input.context.dryRun);
	const dir = input.templatesDir ?? join(input.context.repoRoot, "templates");

	let names: string[];
	let version: string;
	try {
		names = templateFolders(dir);
		if (names.length === 0) return stop("skip", `no template folders under ${dir}`);
		version = templatesVersion(dir);
		const only = input.only ?? [];
		if (only.length > 0) {
			const unknown = only.filter((name) => !names.includes(name));
			if (unknown.length > 0) {
				return stop("fail", `no template named ${unknown.join(", ")} (templates: ${names.join(", ")})`);
			}
			names = names.filter((name) => only.includes(name));
		}
	} catch (err) {
		return stop("fail", errorMessage(err));
	}
	const org = input.context.org;
	if (!org) return stop("fail", "no organization to publish to: set `org` in the config or pass --org");
	const tag = `templates-v${version}`;
	const majorTag = `templates-v${version.split(".")[0]}`;

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "sync templates");
	const source: Source | undefined = loader.has("source") ? loader.get("source") : undefined;
	if (!source?.readTree || !source.commitFiles || !source.ensureTag || !source.moveTag) {
		return stop(
			"fail",
			whyMissing(
				loader,
				"source",
				"no `source` provider that can read a file tree (`readTree`), commit files (`commitFiles`) and tag is available"
			)
		);
	}
	const { readTree, commitFiles, ensureTag, moveTag, createPullRequest, mergePullRequest, deleteBranch } = source;
	// A source that opens and merges pull requests carries the change through one, so a ruleset that refuses a direct
	// commit does not stop it (#2941); any other commits straight to the default branch.
	const viaPullRequest = Boolean(createPullRequest && mergePullRequest);

	// Read first: what differs decides what is written, and nothing is written until it is asked.
	const results: TemplateSyncResult[] = [];
	const planned: Planned[] = [];
	for (const name of names) {
		const repo = `${org}/${name}-template`;
		try {
			const files = templateFiles(join(dir, name));
			const tree = await readTree.call(source, repo);
			planned.push({
				name,
				repo,
				base: tree.commit,
				branch: tree.branch,
				plan: planTemplateSync({ files, remote: tree.entries }),
			});
		} catch (err) {
			row("fail", name, repo, describeError(err));
			results.push({
				name,
				repo,
				status: "fail",
				created: 0,
				updated: 0,
				removed: 0,
				reason: errorMessage(err),
			});
		}
	}

	if (dryRun) {
		for (const p of planned) {
			row(
				"skip",
				p.name,
				p.repo,
				`dry run, nothing written: ${counts(p.plan)}; would tag ${tag} and move ${majorTag}`
			);
			results.push({
				name: p.name,
				repo: p.repo,
				status: "skip",
				created: p.plan.create.length,
				updated: p.plan.update.length,
				removed: p.plan.remove.length,
			});
		}
		summary(results);
		return { status: results.some((r) => r.status === "fail") ? "fail" : "ok", version, templates: results };
	}

	if (planned.length > 0 && !input.yes) {
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		if (!interactive) {
			throw new NonInteractiveError(
				"`sync templates` writes to the template repos; pass --yes to run it without asking, or --dry-run to look"
			);
		}
		const proceed = await (input.confirm ?? ((q) => confirm({ message: q, default: false })))(
			`Publish ${planned.length} template(s) as ${tag} (and ${majorTag})?`
		);
		if (!proceed) {
			for (const p of planned) {
				row("skip", p.name, p.repo, "cancelled; nothing was changed");
				results.push({ name: p.name, repo: p.repo, status: "skip", created: 0, updated: 0, removed: 0 });
			}
			summary(results);
			return { status: "cancelled", version, templates: results };
		}
	}

	const message = `chore: sync from ${HOLOCRON_REPO} ${tag}`;
	for (const { name, repo, base, branch, plan } of planned) {
		const result: TemplateSyncResult = { name, repo, status: "ok", created: 0, updated: 0, removed: 0 };
		try {
			// Nothing to change makes no commit and no call; a rerun only finds the tags where they are.
			if (plan.changes.length > 0) {
				const carrier = `sync/${tag}`;
				const done = await commitFiles.call(source, {
					repo,
					message,
					changes: plan.changes,
					base,
					...(viaPullRequest ? { branch: carrier } : {}),
				});
				result.commit = done.commit;
				result.created = plan.create.length;
				result.updated = plan.update.length;
				result.removed = plan.remove.length;
				if (viaPullRequest) {
					const opened = await createPullRequest!.call(
						source,
						{
							title: message,
							head: carrier,
							base: branch,
							draft: false,
							body: `Published by \`holocron sync templates\` from ${HOLOCRON_REPO} as ${tag}: ${counts(plan)}.`,
						},
						repo
					);
					result.pullRequest = opened.pullRequest.number;
					const merged = await mergePullRequest!.call(
						source,
						opened.pullRequest.number,
						{ method: "squash", title: message },
						repo
					);
					if (!merged.merged) {
						// Not tagged: a tag made now would point at the old head. A rerun after it merges finds nothing to
						// change and makes the tags.
						result.status = "skip";
						result.reason = merged.reason ?? "not mergeable yet";
						row(
							"skip",
							name,
							repo,
							`opened #${opened.pullRequest.number}, not merged yet (${result.reason}); run it again after it merges to tag ${tag}`
						);
						results.push(result);
						continue;
					}
					if (merged.commit) result.commit = merged.commit;
					await deleteBranch?.call(source, carrier, repo);
				}
			}
			try {
				result.tagged = await ensureTag.call(source, tag, repo);
			} catch (err) {
				if (!(err instanceof Error && err.name === "TagConflictError")) throw err;
				// The files were published, but the version did not change (a commit that does not release, such as `ci:`
				// or `docs:`, touched the folder), and a version tag is never moved. Not a fault: the next release tags it.
				// The major tag stays where it is, so it never points at content its version tag does not have.
				result.status = "skip";
				result.reason = errorMessage(err);
				row(
					"skip",
					name,
					repo,
					`${
						result.commit ? "published" : "already up to date"
					}, but ${tag} is at older content: the folder changed without a release, so the next release of the templates group tags it`
				);
				results.push(result);
				continue;
			}
			result.majorMoved = await moveTag.call(source, majorTag, repo);
			row(
				"ok",
				name,
				repo,
				`${
					result.commit
						? `${result.pullRequest ? `merged #${result.pullRequest}` : "committed"} ${result.commit.slice(0, 7)} (${result.created} created, ${result.updated} replaced, ${result.removed} removed)`
						: "already up to date"
				}; ${
					result.tagged ? `tagged ${tag}` : `${tag} already there`
				}; ${result.majorMoved ? `${majorTag} moved here` : `${majorTag} already here`}`
			);
		} catch (err) {
			result.status = "fail";
			result.reason = errorMessage(err);
			row("fail", name, repo, describeError(err));
		}
		results.push(result);
	}
	summary(results);
	return { status: results.some((r) => r.status === "fail") ? "fail" : "ok", version, templates: results };
}
