/**
 * `holocron screenshot`: before and after UI screenshots in the pull request (spec `tool-screenshot-command`, #3401).
 *
 * Two steps, run by the author. The first captures the pages `screenshots` in `holocron.config` lists and writes each
 * picture to the `<name>.screenshot.png` beside the source it shows (only when its bytes changed; `--check` writes
 * nothing and fails on a stale one). After the author commits and pushes them, `--body` puts the changed pictures into
 * the open pull request's body, between markers, leaving the rest of the text alone ("before" is the file at the base
 * commit). CI never pushes a commit for this.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { parseGitRemoteUrl } from "@theholocron/git-utils";
import { runGit } from "@theholocron/kyber/git";
import { errorMessage } from "@theholocron/misc-utils";

import { assertPluginsResolvable } from "../../plugin/index.js";
import { captureScreenshots } from "../../screenshot/capture-screenshots/index.js";
import { createPlaywrightDriver } from "../../screenshot/playwright-driver/index.js";
import {
	applyScreenshotBlock,
	renderScreenshotBlock,
	type ScreenshotRow,
} from "../../screenshot/screenshot-block/index.js";
import { type ScreenshotJob, screenshotJobs } from "../../screenshot/screenshot-jobs/index.js";
import type {
	RunScreenshotInput,
	ScreenshotFiles,
	ScreenshotOutcome,
	ScreenshotPageReport,
	ScreenshotReport,
} from "./screenshot.type.js";

/** The files on disk, from the repository root. */
const diskFiles = (root: string): ScreenshotFiles => ({
	async read(path) {
		try {
			return await readFile(join(root, path));
		} catch {
			return undefined;
		}
	},
	async write(path, data) {
		await mkdir(dirname(join(root, path)), { recursive: true });
		await writeFile(join(root, path), data);
	},
});

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => Buffer.from(a).equals(Buffer.from(b));

const failed = (
	print: (line: string) => void,
	message: string,
	pages: ScreenshotPageReport[] = []
): ScreenshotReport => {
	print(`  ✗ ${message}`);
	return { status: "fail", pages, message };
};

export async function runScreenshot(input: RunScreenshotInput): Promise<ScreenshotReport> {
	const { print, logger } = input;
	const dryRun = input.context.dryRun === true;
	print(`Holocron screenshot${input.body ? " --body" : input.check ? " --check" : ""}${dryRun ? " (dry-run)" : ""}`);

	const config = input.loaded.resolved.screenshots;
	if (!config) return failed(print, "no `screenshots` block in holocron.config: list the pages to capture");
	let jobs: ScreenshotJob[];
	try {
		jobs = screenshotJobs(config, {
			...(input.app ? { app: input.app } : {}),
			...(input.baseUrl ? { baseUrl: input.baseUrl } : {}),
		});
	} catch (err) {
		return failed(print, errorMessage(err));
	}
	const report = input.body ? await postBody(input, jobs) : await capture(input, jobs);
	logger.info(
		{
			status: report.status,
			pages: report.pages.length,
			mode: input.body ? "body" : input.check ? "check" : "capture",
		},
		"screenshot"
	);
	return report;
}

/** Capture every page, then write the pictures that changed (or, with `--check`, name the ones that did). */
async function capture(input: RunScreenshotInput, jobs: ScreenshotJob[]): Promise<ScreenshotReport> {
	const { print } = input;
	const dryRun = input.context.dryRun === true;
	const files = input.files ?? diskFiles(input.context.repoRoot);
	const auth = await authFor(input, jobs);
	if (typeof auth === "string") return failed(print, auth);

	let driver;
	try {
		driver = await (input.createDriver ?? ((root) => createPlaywrightDriver({ repoRoot: root })))(
			input.context.repoRoot
		);
	} catch (err) {
		return failed(print, errorMessage(err));
	}
	let results;
	try {
		results = await captureScreenshots({ jobs, driver, ...(auth ? { auth } : {}) });
	} finally {
		await driver.close();
	}

	const pages: ScreenshotPageReport[] = [];
	// A cause shared by several pages (no Clerk key: every signed-in page fails the same way) is said once; the report
	// keeps each page's own message.
	let lastFailure: string | undefined;
	for (const result of results) {
		const { file, path } = result.job;
		if (result.status === "fail") {
			print(`  ✗ ${path} (${file}): ${result.message === lastFailure ? "same reason as above" : result.message}`);
			lastFailure = result.message;
			pages.push({ file, outcome: "failed", message: result.message });
			continue;
		}
		const held = await files.read(file);
		const outcome: ScreenshotOutcome =
			held && sameBytes(held, result.png) ? "unchanged" : input.check || dryRun ? "stale" : "written";
		if (outcome === "written") await files.write(file, result.png);
		const redacted = result.redacted > 0 ? `, ${result.redacted} redacted` : "";
		const mark = outcome === "unchanged" ? "=" : outcome === "written" ? "✓" : "~";
		const word = outcome === "stale" ? (dryRun && !input.check ? "would write" : "stale") : outcome;
		print(`  ${mark} ${path} → ${file} (${word}${redacted})`);
		pages.push({ file, outcome });
	}

	const bad = pages.some((p) => p.outcome === "failed");
	const stale = pages.some((p) => p.outcome === "stale");
	if (bad || (input.check && stale)) {
		return {
			status: "fail",
			pages,
			message: bad ? "a page could not be captured" : "a committed screenshot is stale",
		};
	}
	if (pages.some((p) => p.outcome === "written")) {
		print(
			"  Commit and push the screenshots, then run `holocron screenshot --body` to put them in the pull request."
		);
	}
	return { status: dryRun ? "dry-run" : "ok", pages };
}

/** The `auth` provider, when a page signs in: `undefined` when none does, a string (why not) when it cannot be had. */
async function authFor(input: RunScreenshotInput, jobs: ScreenshotJob[]) {
	if (!jobs.some((job) => job.auth)) return undefined;
	const { loader } = input;
	await loader.load();
	assertPluginsResolvable(loader, "screenshot");
	if (!loader.has("auth")) return "a page signs in, so an `auth` provider must be configured in holocron.config";
	const auth = loader.get("auth");
	if (!auth.createSignInToken) {
		return `the \`${auth.providerName}\` auth provider cannot make a sign-in ticket (no \`createSignInToken\`)`;
	}
	return auth;
}

/** Put the committed pictures into the open pull request's body. */
async function postBody(input: RunScreenshotInput, jobs: ScreenshotJob[]): Promise<ScreenshotReport> {
	const { print, loader } = input;
	const dryRun = input.context.dryRun === true;
	const git = input.git ?? ((args) => runGit(args, input.context.repoRoot));
	const pages: ScreenshotPageReport[] = jobs.map((job) => ({ file: job.file, outcome: "unchanged" }));
	try {
		const paths = jobs.map((job) => job.file);
		if (git(["status", "--porcelain", "--", ...paths]) !== "") {
			return failed(
				print,
				"a screenshot has uncommitted changes: commit them first, so the body links the committed files",
				pages
			);
		}
		const head = git(["rev-parse", "HEAD"]);
		const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
		const defaultBranch = input.loaded.resolved.repo?.defaultBranch ?? "main";
		const base = git(["merge-base", "HEAD", `origin/${defaultBranch}`]);
		const remote = parseGitRemoteUrl(git(["remote", "get-url", "origin"]));
		if (!remote)
			return failed(print, "the `origin` remote is not a repository address this command understands", pages);

		const blob = (sha: string, file: string): string | undefined => {
			try {
				return git(["rev-parse", `${sha}:${file}`]);
			} catch {
				return undefined;
			}
		};
		const rows: ScreenshotRow[] = [];
		for (const job of jobs) {
			const now = blob(head, job.file);
			if (now === undefined) {
				return failed(
					print,
					`${job.file} is not committed: run \`holocron screenshot\`, commit it, then run --body`,
					pages
				);
			}
			const before = blob(base, job.file);
			rows.push({
				app: job.app,
				path: job.path,
				file: job.file,
				change: before === undefined ? "new" : before === now ? "unchanged" : "changed",
			});
		}

		if (git(["branch", "-r", "--contains", head]) === "") {
			print("  ! the branch is not pushed yet, so the images will not load until it is");
		}
		await loader.load();
		assertPluginsResolvable(loader, "screenshot");
		const source = loader.get("source");
		if (!source.listPullRequests || !source.updatePullRequest) {
			return failed(print, `the \`${source.providerName}\` source cannot list or update pull requests`, pages);
		}
		const pull = (await source.listPullRequests("open")).find((pr) => pr.branch === branch);
		if (!pull)
			return failed(print, `no open pull request for the branch ${branch}: open one, then run --body`, pages);

		const lines = renderScreenshotBlock({
			rows,
			repo: remote.slug,
			baseSha: base,
			headSha: head,
			...(input.showBefore ? { showBefore: true } : {}),
		});
		const next = applyScreenshotBlock(pull.body ?? "", lines);
		for (const line of lines) print(`  ${line}`);
		if (next === (pull.body ?? "")) {
			print(`  = pull request #${pull.number} already has this block`);
			return { status: dryRun ? "dry-run" : "ok", pages };
		}
		if (dryRun) {
			print(`  (dry-run) pull request #${pull.number}'s body is not changed`);
			return { status: "dry-run", pages };
		}
		await source.updatePullRequest(pull.number, { body: next });
		print(`  ✓ pull request #${pull.number}'s body has the screenshots (${source.providerName})`);
		return { status: "ok", pages };
	} catch (err) {
		return failed(print, errorMessage(err), pages);
	}
}
