import type {
	AppStoreConnectClient,
	AscApp,
	AscAppStoreVersion,
	AscBetaGroup,
	AscBuild,
	AscBuildUpload,
	AscPlatform,
} from "@theholocron/app-store-connect-client";

import type { AscContext } from "./context.js";

/** The app a fake team has, with an invented bundle ID. */
export const ASC_APP: AscApp = { id: "100", name: "Example", bundleId: "com.example.app" };

/** The key a fake machine hands out. The text is a marker, so a test can check that it is never printed. */
export const SECRET_KEY_TEXT = "SECRET-KEY-TEXT";

/** What the fake App Store Connect holds and how it behaves. */
export interface AscOptions {
	/** `false`: no key is set. */
	key?: boolean;
	/** The app for the bundle ID; `null` means the team has none. */
	app?: AscApp | null;
	/** Whether the configured bundle ID is registered. */
	registeredBundleId?: boolean;
	/** The highest build number Apple has; `""` means it has none. */
	latest?: string;
	/** What each look at the build list shows, in order, the last one repeating: a state, or `none` for not received yet. */
	buildStates?: ("none" | AscBuild["processingState"])[];
	/** The TestFlight groups. */
	groups?: AscBetaGroup[];
	/** Read-back group membership on each poll, last value repeats. */
	groupMembership?: boolean[];
	/** Existing uploads, before they appear as builds. */
	uploads?: AscBuildUpload[];
	/** The visible processed build number (when an earlier failed upload consumed a number). */
	processedBuildNumber?: string;
	/** Test the expired and ambiguous processing paths. */
	expired?: boolean;
	duplicateBuild?: boolean;
	/** The version being prepared; `null` for none. */
	draft?: AscAppStoreVersion | null;
	/** The platforms the app has a version for. */
	platforms?: AscPlatform[];
	/** Makes the first call to the API fail with this message. */
	fails?: string | { status: number; message: string; details?: string };
	/** How long Apple may take, in milliseconds. */
	timeoutMs?: number;
}

/**
 * A fake App Store Connect and its clock. Every call is recorded in `calls` as `<group>.<method> <arguments>`; `sleep`
 * moves the clock, so a wait for Apple ends in a test without waiting.
 */
export function fakeAsc(over: AscOptions = {}) {
	const calls: string[] = [];
	let clock = Date.parse("2026-01-01T00:00:00Z");
	let looks = 0;
	let groupLooks = 0;
	const membership = over.groupMembership ?? [true];
	let failed = false;
	const record = <T>(name: string, value: T): Promise<T> => {
		calls.push(name);
		if (over.fails && !failed) {
			failed = true;
			return Promise.reject(typeof over.fails === "string" ? new Error(over.fails) : over.fails);
		}
		return Promise.resolve(value);
	};
	const app = over.app === undefined ? ASC_APP : (over.app ?? undefined);
	const states = over.buildStates ?? ["VALID"];
	const latest = over.latest ?? "41";
	const next = over.processedBuildNumber ?? String(Number.parseInt(latest || "0", 10) + 1);
	const draft = over.draft ?? undefined;
	const client = {
		apps: { findByBundleId: () => record("apps.findByBundleId", app) },
		provisioning: {
			hasBundleId: () => record("provisioning.hasBundleId", over.registeredBundleId ?? true),
			readDistributionCertificates: () => record("provisioning.readDistributionCertificates", undefined),
		},
		builds: {
			latestNumber: () => record("builds.latestNumber", latest === "" ? undefined : latest),
			list: () => {
				const state = states[Math.min(looks++, states.length - 1)]!;
				const found: AscBuild[] =
					state === "none"
						? []
						: [
								{
									id: `build-${next}`,
									version: next,
									processingState: state,
									expired: over.expired ?? false,
								},
							];
				return record(
					"builds.list",
					over.duplicateBuild && found[0] ? [...found, { ...found[0], id: "duplicate" }] : found
				);
			},
		},
		buildUploads: { list: () => record("buildUploads.list", over.uploads ?? []) },
		betaGroups: {
			list: () => record("betaGroups.list", over.groups ?? [{ id: "g1", name: "Team", isInternal: true }]),
			hasBuild: (groupId: string, buildId: string) =>
				record(
					`betaGroups.hasBuild ${groupId} ${buildId}`,
					membership[Math.min(groupLooks++, membership.length - 1)]!
				),
			addBuild: (groupId: string, buildId: string) =>
				record(`betaGroups.addBuild ${groupId} ${buildId}`, undefined),
		},
		appStoreVersions: {
			platforms: () => record("appStoreVersions.platforms", over.platforms ?? (["IOS"] as AscPlatform[])),
			findDraft: () => record("appStoreVersions.findDraft", draft),
			createDraft: (_app: string, platform: AscPlatform, versionString: string) =>
				record(`appStoreVersions.createDraft ${platform} ${versionString}`, {
					id: "v-new",
					versionString,
					platform,
					state: "PREPARE_FOR_SUBMISSION",
				}),
			attachBuild: (versionId: string, buildId: string) =>
				record(`appStoreVersions.attachBuild ${versionId} ${buildId}`, undefined),
		},
	} as unknown as AppStoreConnectClient;
	const ctx: AscContext = {
		credentials: () =>
			over.key === false
				? {
						ok: false,
						missing: ["HOLOCRON_APP_STORE_CONNECT_KEY_ID", "HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY"],
					}
				: {
						ok: true,
						credentials: {
							keyId: "ABC1234567",
							issuerId: "00000000-0000-4000-8000-000000000000",
							privateKey: SECRET_KEY_TEXT,
						},
					},
		client: async () => client,
		sleep: async (ms) => {
			clock += ms;
		},
		now: () => clock,
		onStop: () => () => {},
		processingTimeoutMs: over.timeoutMs ?? 10 * 60_000,
		pollIntervalMs: 30_000,
	};
	return { ctx, calls, clock: () => clock };
}
