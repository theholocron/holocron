/**
 * `deploy <app> --env preview|production` for an Xcode app: TestFlight, then the App Store's draft.
 *
 * What it does, in order: refuses a checkout with uncommitted changes (unless `allowDirty`); asks App Store Connect for the
 * newest build number and uses the next one **for the archive only**, as a build setting, so no file changes; archives;
 * exports with a generated options file whose destination is `upload`, so Xcode sends the build itself; waits, with a limit
 * and progress, until Apple has processed it; then `preview` adds the build to the internal TestFlight group the config
 * names, and `production` attaches it to the draft version (making the draft when there is none) and stops.
 *
 * What it never does: submit for review, release, or answer Apple's encryption, privacy or age questions. A person does
 * those in App Store Connect. The key arrives as values, is written to a private folder for the run and removed after, and
 * is never printed.
 */

import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

import type { AscBuild, AscPlatform } from "@theholocron/app-store-connect-client";
import type { NativeReleaseOptions, NativeResult } from "@theholocron/cli";

import type { AppleApp, ApplePlatform } from "./apple-app.js";
import { archiveProblem } from "./archive-validation.js";
import { nextBuildNumber } from "./build-number.js";
import { type AppleContext, type AscCredentials, failure, result } from "./context.js";
import { archiveDestination } from "./destination.js";
import { authArgs, withPrivateKey } from "./key-file.js";
import { displayCommand, releaseScriptEnvironment } from "./shell.js";
import {
	archiveArgs,
	buildSettingsArgs,
	derivedDataPath,
	exportArchiveArgs,
	exportOptionsPlist,
	marketingVersion,
	releaseBuildSettings,
} from "./xcodebuild.js";

/** The platform App Store Connect names for each of ours. A watchOS app is delivered inside its iOS app, so it has none. */
export const ASC_PLATFORM: Partial<Record<ApplePlatform, AscPlatform>> = {
	ios: "IOS",
	macos: "MAC_OS",
	tvos: "TV_OS",
	visionos: "VISION_OS",
};

/** What a person still has to do in App Store Connect after `production`; this never does them. */
const STILL_TO_DO =
	"Still to do there, by a person: the version's release notes and screenshots, the encryption, privacy and age-rating answers, and the submission for review. Nothing was submitted or released.";

type Waited =
	| { state: "valid"; build: AscBuild }
	| { state: "failed"; build: AscBuild }
	| { state: "timeout" }
	| { state: "ambiguous" };

/** Looks at the upload until Apple has processed it, gives up after the context's limit, and says what it sees. */
async function waitForBuild(
	ctx: AppleContext,
	list: () => Promise<AscBuild[]>,
	number: string,
	say: ((line: string) => void) | undefined
): Promise<Waited> {
	const deadline = ctx.asc.now() + ctx.asc.processingTimeoutMs;
	for (;;) {
		const matches = (await list()).filter((build) => build.version === number);
		if (matches.length > 1) return { state: "ambiguous" };
		const found = matches[0];
		if (found) {
			say?.(`Apple has build ${number}: ${found.processingState}`);
			if (found.processingState === "VALID" && !found.expired) return { state: "valid", build: found };
			if (found.expired || found.processingState === "FAILED" || found.processingState === "INVALID") {
				return { state: "failed", build: found };
			}
		} else {
			say?.(`Waiting for Apple to receive build ${number}`);
		}
		if (ctx.asc.now() >= deadline) return { state: "timeout" };
		await ctx.asc.sleep(ctx.asc.pollIntervalMs);
	}
}

/** Report status only, rather than the response body or details that may contain credentials. */
function safeReleaseError(error: unknown): NativeResult {
	const status = (error as { status?: unknown } | null)?.status;
	const detail =
		typeof status === "number" && Number.isInteger(status) && status >= 400 && status <= 599
			? `App Store Connect returned HTTP ${status}`
			: "The release operation could not be completed";
	return result("fail", `${detail}; inspect App Store Connect before retrying an upload`);
}

/** Poll for read-back within two minutes, so a successful POST alone does not prove delivery. */
async function groupConfirmed(ctx: AppleContext, check: () => Promise<boolean>): Promise<boolean> {
	const deadline = ctx.asc.now() + 120_000;
	for (;;) {
		if (await check()) return true;
		if (ctx.asc.now() >= deadline) return false;
		await ctx.asc.sleep(Math.max(0, Math.min(ctx.asc.pollIntervalMs, deadline - ctx.asc.now())));
	}
}

/**
 * Releases the app. A dry run needs no key: it prints the commands with the key's path and the build number as
 * placeholders and calls nobody.
 *
 * @param ctx - The machine.
 * @param app - The checked app.
 * @param target - `preview` for TestFlight, `production` for the App Store's draft.
 * @param options - `dryRun`, `allowDirty` and where output goes.
 */
export async function releaseApp(
	ctx: AppleContext,
	app: AppleApp,
	target: "preview" | "production",
	options: NativeReleaseOptions
): Promise<NativeResult> {
	// A dry run or invalid release never takes a lock or touches the filesystem.
	if (
		options.dryRun ||
		ASC_PLATFORM[app.platform] === undefined ||
		(target === "preview" && app.testflightGroup === undefined)
	) {
		return releaseUnlocked(ctx, app, target, options);
	}
	// The same app may be configured in more than one checkout. Key the lock by
	// bundle ID, not checkout/name/target, before looking up the next build number. This is a local cache lock;
	// generated CI also serializes the bundle across its repository, and callers must not publish from other hosts concurrently.
	const key = createHash("sha256").update(app.bundleId).digest("hex");
	const lock = join(ctx.cacheRoot, "holocron", "apple", "release-locks", key);
	if (!(await ctx.files.tryCreateLock(lock))) {
		return result(
			"fail",
			`another release of ${app.bundleId} may be in progress; retry after it completes. If interrupted, remove ${lock} only after confirming no release or Xcode upload is running. Nothing was built`
		);
	}
	try {
		return await releaseUnlocked(ctx, app, target, options);
	} catch (error) {
		return safeReleaseError(error);
	} finally {
		await ctx.files.remove(lock);
	}
}

async function releaseUnlocked(
	ctx: AppleContext,
	app: AppleApp,
	target: "preview" | "production",
	options: NativeReleaseOptions
): Promise<NativeResult> {
	const platform = ASC_PLATFORM[app.platform];
	if (platform === undefined) {
		return result("fail", `a ${app.platform} app is delivered inside its iOS app; release the iOS app instead`);
	}
	if (target === "preview" && app.testflightGroup === undefined) {
		return result(
			"fail",
			`\`apps[${app.name}].apple.testflightGroup\` must name the internal TestFlight group a preview release adds the build to`
		);
	}

	const derivedData = derivedDataPath(ctx.cacheRoot, app);
	const base = dirname(derivedData);
	const archivePath = join(base, "Archive", `${app.name}.xcarchive`);
	const exportPath = join(base, "Export");
	const destination = archiveDestination(app.platform);
	const pre = target === "preview" ? app.release?.preArchive : undefined;
	const post = target === "preview" ? app.release?.postArchive : undefined;
	const commandsFor = (number: string, auth: readonly string[], plist: string): string[] => [
		...(pre ? [displayCommand(pre[0]!, pre.slice(1))] : []),
		...(app.generate ? [displayCommand(app.generate[0]!, app.generate.slice(1))] : []),
		displayCommand("xcodebuild", archiveArgs(app, destination, archivePath, derivedData, number, auth, target)),
		...(post ? [displayCommand(post[0]!, [...post.slice(1), archivePath])] : []),
		displayCommand("xcodebuild", exportArchiveArgs(archivePath, plist, exportPath, auth)),
	];
	const placeholderAuth = authArgs({ keyId: "<key id>", issuerId: "<issuer id>" }, "<key file>");
	if (options.dryRun) {
		return result(
			"ok",
			`would release ${app.name} to ${target === "preview" ? "TestFlight" : "the App Store (a draft, never submitted)"}`,
			commandsFor("<next build number>", placeholderAuth, "<export options>")
		);
	}

	const keys = ctx.asc.credentials();
	if (!keys.ok) {
		return result(
			"fail",
			`no App Store Connect key: set ${keys.missing.join(", ")} (in the environment or the vault Environment). Nothing was built`
		);
	}
	const credentials: AscCredentials = keys.credentials;

	const git = await ctx.runner.capture("git", ["status", "--porcelain"], { cwd: app.repoRoot });
	if (git.code !== 0) return result("fail", `${failure("git status", git)}; nothing was built`);
	const changed = git.stdout.split("\n").filter((line) => line.trim() !== "").length;
	if (changed > 0 && !options.allowDirty) {
		return result(
			"fail",
			`the checkout has ${changed} uncommitted change${changed === 1 ? "" : "s"}; commit them, or pass --allow-dirty. Nothing was built`
		);
	}

	const client = await ctx.asc.client(credentials);
	const found = await client.apps.findByBundleId(app.bundleId);
	if (!found) {
		return result(
			"fail",
			`App Store Connect has no app for ${app.bundleId}; make it there first. Nothing was built`
		);
	}
	const appUrl = `https://appstoreconnect.apple.com/apps/${found.id}`;

	let groupId: string | undefined;
	if (target === "preview") {
		const groups = await client.betaGroups.list(found.id);
		const matches = groups.filter((candidate) => candidate.isInternal && candidate.name === app.testflightGroup);
		if (matches.length > 1)
			return result(
				"fail",
				"More than one internal TestFlight group matches the configured name. Nothing was built"
			);
		const group = matches[0];
		if (!group) {
			const internal = groups.filter((candidate) => candidate.isInternal).map((candidate) => candidate.name);
			return result(
				"fail",
				`${app.name} has no internal TestFlight group named "${app.testflightGroup}" (internal groups: ${internal.join(", ") || "none"}). Nothing was built`
			);
		}
		groupId = group.id;
	}

	let latest = await client.builds.latestNumber(found.id, platform);
	if (target === "preview") {
		const { compareBuildNumbers } = await import("@theholocron/app-store-connect-client");
		const visibleLatest = latest;
		const uploads = (await client.buildUploads.list(found.id)).filter(
			(upload) => upload.platform === undefined || upload.platform === platform
		);
		for (const upload of uploads) {
			if (
				!/^\d+(?:\.\d+)*$/.test(upload.buildNumber) ||
				(upload.state !== "FAILED" && upload.state !== "COMPLETE") ||
				(upload.state === "COMPLETE" &&
					(visibleLatest === undefined || compareBuildNumbers(upload.buildNumber, visibleLatest) > 0))
			) {
				return result(
					"fail",
					`An existing build upload is not reconciled; inspect ${appUrl}/testflight before retrying. Nothing was built`
				);
			}
			if (latest === undefined || compareBuildNumbers(upload.buildNumber, latest) > 0)
				latest = upload.buildNumber;
		}
	}
	const number = nextBuildNumber(latest);
	if (number === undefined) {
		return result(
			"fail",
			"could not work out the next build number from the newest one Apple has. Nothing was built"
		);
	}

	if (target === "preview" && app.release?.buildNumberFormat === "integer" && !/^\d+$/.test(number)) {
		return result(
			"fail",
			"The app requires an integer build number but App Store Connect has a dotted build number. Nothing was built"
		);
	}

	const captureRun = { cwd: app.dir, env: releaseScriptEnvironment() };
	const run = { ...captureRun, ...(options.onOutput ? { onOutput: options.onOutput } : {}) };
	const hookRun = { ...run, timeoutMs: app.release?.hookTimeoutMs ?? 300_000 };
	if (pre) {
		const verified = await ctx.runner.stream(pre[0]!, pre.slice(1), hookRun);
		if (verified.code !== 0)
			return result("fail", `pre-archive verification: ${failure(pre[0]!, verified)}; nothing was uploaded`);
	}
	if (app.generate) {
		const generated = await ctx.runner.stream(app.generate[0]!, app.generate.slice(1), run);
		if (generated.code !== 0) return result("fail", failure(app.generate[0]!, generated));
	}
	let version: string | undefined;
	if (target === "production" || app.developerTeamId !== undefined) {
		const args = buildSettingsArgs(app, destination, derivedData);
		// Without an explicit team, retain the original production default-build version lookup.
		const settings = await ctx.runner.capture(
			"xcodebuild",
			app.developerTeamId === undefined
				? args
				: ["archive", ...args, ...releaseBuildSettings(app, number, target)],
			captureRun
		);
		version =
			settings.code === 0
				? marketingVersion(settings.stdout, app.bundleId, app.developerTeamId !== undefined)
				: undefined;
		if (version === undefined) {
			return result(
				"fail",
				"could not read the app's marketing version (MARKETING_VERSION); nothing was uploaded"
			);
		}
	}
	const shown = commandsFor(number, placeholderAuth, "<export options>");
	options.onOutput?.(`Releasing ${app.name} as build ${number}`);

	// A previous interrupted or rejected archive must not be reused by a new release.
	await ctx.files.remove(archivePath);
	const archived = await withPrivateKey(ctx, credentials.privateKey, async (_folder, keyPath) =>
		ctx.runner.stream(
			"xcodebuild",
			archiveArgs(app, destination, archivePath, derivedData, number, authArgs(credentials, keyPath), target),
			run
		)
	);
	if (archived.code !== 0) {
		await ctx.files.remove(archivePath);
		return result("fail", `${failure("xcodebuild archive", archived)}; nothing was uploaded`, shown);
	}
	// The archive key has been removed before any application-specific validation script runs.
	if (post) {
		const checked = await ctx.runner.stream(post[0]!, [...post.slice(1), archivePath], hookRun);
		if (checked.code !== 0) {
			await ctx.files.remove(archivePath);
			return result(
				"fail",
				`post-archive validation: ${failure(post[0]!, checked)}; nothing was uploaded`,
				shown
			);
		}
	}
	if (app.developerTeamId !== undefined) {
		const problem = await archiveProblem(
			ctx.runner,
			captureRun,
			app,
			archivePath,
			number,
			version!,
			app.developerTeamId
		);
		if (problem !== undefined) {
			await ctx.files.remove(archivePath);
			return result("fail", `${problem}; nothing was uploaded`, shown);
		}
	}
	const exported = await withPrivateKey(ctx, credentials.privateKey, async (folder, keyPath) => {
		const plist = join(folder, "ExportOptions.plist");
		await ctx.files.writePrivate(plist, exportOptionsPlist(target, app.developerTeamId));
		return ctx.runner.stream(
			"xcodebuild",
			exportArchiveArgs(archivePath, plist, exportPath, authArgs(credentials, keyPath)),
			run
		);
	});
	if (exported.code !== 0)
		return result("fail", `${failure("xcodebuild -exportArchive", exported)}; the upload did not finish`, shown);

	const waited = await waitForBuild(ctx, () => client.builds.list(found.id, platform), number, options.onOutput);
	if (waited.state === "ambiguous") {
		return result(
			"fail",
			`More than one build matches ${number}; inspect ${appUrl}/testflight before retrying`,
			shown
		);
	}
	if (waited.state === "failed") {
		return result(
			"fail",
			`Apple could not process build ${number} (${waited.build.processingState}); see ${appUrl}/testflight`,
			shown
		);
	}
	if (waited.state === "timeout") {
		const minutes = Math.round(ctx.asc.processingTimeoutMs / 60_000);
		return result(
			target === "preview" ? "fail" : "ok",
			`uploaded build ${number}; Apple had not finished processing it after ${minutes} minutes. Check ${appUrl}/testflight, and ${target === "preview" ? "add it to the group there when it is ready" : "attach it to the version there when it is ready"}`,
			shown
		);
	}

	if (target === "preview") {
		await client.betaGroups.addBuild(groupId!, waited.build.id);
		if (!(await groupConfirmed(ctx, () => client.betaGroups.hasBuild(groupId!, waited.build.id)))) {
			return result(
				"fail",
				`Build ${number} is processed but group membership is not confirmed; inspect ${appUrl}/testflight before retrying`,
				shown
			);
		}
		return result("ok", `uploaded build ${number} and added it to the "${app.testflightGroup}" group`, shown);
	}
	const draft =
		(await client.appStoreVersions.findDraft(found.id, platform)) ??
		(await client.appStoreVersions.createDraft(found.id, platform, version!));
	await client.appStoreVersions.attachBuild(draft.id, waited.build.id);
	return result(
		"ok",
		`uploaded build ${number} and attached it to the ${draft.versionString} draft at ${appUrl}/appstore. ${STILL_TO_DO}`,
		shown
	);
}
