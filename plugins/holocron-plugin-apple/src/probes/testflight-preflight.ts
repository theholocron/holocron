import type { Probe } from "@theholocron/cli";

import type { ApplePlatform } from "../apple-app.js";
import { nextBuildNumber } from "../build-number.js";
import type { AppleContext } from "../context.js";
import { normalizePrivateKey, teamKeyProblem } from "../private-key.js";
import { ASC_PLATFORM } from "../release.js";

/** Bounds the full read-only operation, including all requests and pagination. */
export const PREFLIGHT_TIMEOUT_MS = 120_000;

/** Report the HTTP status, when available, without copying the response or exception text into CI logs. */
function apiFailure(error: unknown): string {
	if (error instanceof Error && error.name === "IncompleteAscListError")
		return "App Store Connect returned an incomplete list; cannot verify all requested resources";
	const status = (error as { status?: unknown } | null)?.status;
	return typeof status === "number" && Number.isInteger(status) && status >= 400 && status <= 599
		? `App Store Connect returned HTTP ${status}; check team key access and the application settings`
		: "App Store Connect could not be reached or the request could not be completed; check credentials and connectivity";
}

/**
 * Read-only release preflight, independent of Xcode and usable on Linux. Checks the key, app, internal group and build
 * list plus registered bundle ID and distribution certificate metadata. Signing rights are not proved by these reads.
 *
 * @param ctx - The machine.
 */
export function testflightPreflightProbe(ctx: AppleContext): Probe {
	return {
		summary: "Check app, internal TestFlight group, build and provisioning read access without Xcode.",
		writes: false,
		async run(probe) {
			const [bundleId, platform, groupName] = probe.args ?? [];
			const ascPlatform =
				platform && Object.hasOwn(ASC_PLATFORM, platform) ? ASC_PLATFORM[platform as ApplePlatform] : undefined;
			if (!bundleId?.trim() || !groupName?.trim() || !ascPlatform || probe.args?.length !== 3) {
				probe.say({
					status: "fail",
					label: "arguments",
					detail: 'Use holocron probe apple testflight-preflight <bundle-id> <ios|macos|tvos|visionos> "<internal-group>"',
				});
				return;
			}
			const keys = ctx.asc.credentials();
			if (!keys.ok) {
				probe.say({ status: "fail", label: "credentials", detail: `Set ${keys.missing.join(", ")}` });
				return;
			}
			const credentials = { ...keys.credentials, privateKey: normalizePrivateKey(keys.credentials.privateKey) };
			for (const secret of [
				keys.credentials.privateKey,
				credentials.privateKey,
				credentials.keyId,
				credentials.issuerId,
			])
				probe.secret(secret);
			const problem = teamKeyProblem(credentials);
			if (problem) {
				probe.say({ status: "fail", label: "credentials", detail: problem });
				return;
			}
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), PREFLIGHT_TIMEOUT_MS);
			try {
				const client = await ctx.asc.client(credentials, controller.signal);
				const app = await client.apps.findByBundleId(bundleId);
				if (!app || app.bundleId !== bundleId) {
					probe.say({
						status: "fail",
						label: "app",
						detail: "The configured bundle ID is not visible to this key",
					});
					return;
				}
				probe.say({ status: "ok", label: "app", detail: "The key can read the exact app" });
				const groups = await client.betaGroups.list(app.id);
				if (groups.filter((group) => group.isInternal && group.name === groupName).length !== 1) {
					probe.say({
						status: "fail",
						label: "internal group",
						detail: "Exactly one internal TestFlight group must match the configured name",
					});
					return;
				}
				probe.say({ status: "ok", label: "internal group", detail: "The intended internal group is visible" });
				const number = nextBuildNumber(await client.builds.latestNumber(app.id, ascPlatform));
				if (number === undefined) {
					probe.say({
						status: "fail",
						label: "build number",
						detail: "Cannot derive the next build number from App Store Connect",
					});
					return;
				}
				probe.say({
					status: "ok",
					label: "build number",
					detail: "The build list is readable and a next build number is available",
				});
				if (!(await client.provisioning.hasBundleId(bundleId))) {
					probe.say({
						status: "fail",
						label: "registered bundle ID",
						detail: "Exactly one registered bundle ID must match the configured identifier",
					});
					return;
				}
				probe.say({
					status: "ok",
					label: "registered bundle ID",
					detail: "The registered identifier is visible",
				});
				await client.provisioning.readDistributionCertificates();
				probe.say({
					status: "ok",
					label: "distribution certificates",
					detail: "Distribution certificate metadata is readable; the list may be empty",
				});
				probe.say({
					status: "info",
					label: "signing",
					detail: "Read checks do not prove provisioning changes, certificate availability, cloud signing or upload permissions",
				});
			} catch (error) {
				probe.say({
					status: "fail",
					label: "App Store Connect",
					detail: controller.signal.aborted
						? "App Store Connect preflight timed out; retry after checking connectivity"
						: apiFailure(error),
				});
			} finally {
				clearTimeout(timer);
			}
		},
	};
}
