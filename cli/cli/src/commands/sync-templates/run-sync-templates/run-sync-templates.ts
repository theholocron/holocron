/**
 * `holocron sync templates` -- publish each `templates/<type>/` folder to `<org>/<type>-template` and tag that repo
 * `templates-v<version>` (spec `tech-template-repos`, rollout step 3, #2926).
 *
 * Each folder is compared with its repo's default branch; only the difference is written through the `source`
 * capability (files made, replaced, and removed when the repo has them and the folder no longer does), then the repo is
 * tagged with the `templates` group's version from `templates/package.json`, and the major tag (`templates-v1`) is moved
 * to the same commit, so a caller that follows it gets the newest minor. A rerun writes nothing, a version tag already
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
	files: Record<string, string>;
	plan: TemplateSyncPlan;
}

const counts = (p: TemplateSyncPlan): string =>
	`${p.create.length} to create, ${p.update.length} to replace, ${p.remove.length} to remove`;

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
	if (
		!source?.readFile ||
		!source.writeFile ||
		!source.listFiles ||
		!source.deleteFile ||
		!source.ensureTag ||
		!source.moveTag
	) {
		return stop(
			"fail",
			whyMissing(
				loader,
				"source",
				"no `source` provider that can read, write, list and delete files and tag is available"
			)
		);
	}
	const { readFile, writeFile, listFiles, deleteFile, ensureTag, moveTag } = source;

	// Read first: what differs decides what is written, and nothing is written until it is asked.
	const results: TemplateSyncResult[] = [];
	const planned: Planned[] = [];
	for (const name of names) {
		const repo = `${org}/${name}-template`;
		try {
			const files = templateFiles(join(dir, name));
			const remotePaths = await listFiles.call(source, repo);
			const plan = await planTemplateSync({
				files,
				remotePaths,
				read: (path) => readFile.call(source, path, repo),
			});
			planned.push({ name, repo, files, plan });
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
	for (const { name, repo, files, plan } of planned) {
		const result: TemplateSyncResult = { name, repo, status: "ok", created: 0, updated: 0, removed: 0 };
		try {
			for (const path of plan.create) {
				await writeFile.call(source, path, files[path], { message, repo });
				result.created++;
			}
			for (const { path, version: fileVersion } of plan.update) {
				await writeFile.call(source, path, files[path], { message, version: fileVersion, repo });
				result.updated++;
			}
			for (const path of plan.remove) {
				await deleteFile.call(source, path, { message, repo });
				result.removed++;
			}
			result.tagged = await ensureTag.call(source, tag, repo);
			result.majorMoved = await moveTag.call(source, majorTag, repo);
			row(
				"ok",
				name,
				repo,
				`${result.created} created, ${result.updated} replaced, ${result.removed} removed; ${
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
