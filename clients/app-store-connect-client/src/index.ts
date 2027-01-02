import { appStoreVersions } from "./app-store-versions/app-store-versions.js";
import { apps } from "./apps/apps.js";
import { betaGroups } from "./beta-groups/beta-groups.js";
import { buildUploads } from "./build-uploads/build-uploads.js";
import { builds } from "./builds/builds.js";
import { provisioning } from "./provisioning/provisioning.js";
import { type AppStoreConnectClientOptions, createAppStoreConnectRestClient } from "./utils.js";

export type { AscAppStoreVersion } from "./app-store-versions/app-store-versions.js";
export type { AscApp } from "./apps/apps.js";
export { createTokenSigner, type TokenSigner, type TokenSignerOptions } from "./auth/token-signer.js";
export type { AscBetaGroup } from "./beta-groups/beta-groups.js";
export type { AscBuildUpload } from "./build-uploads/build-uploads.js";
export type { AscBuild, AscPlatform, AscProcessingState } from "./builds/builds.js";
export { compareBuildNumbers } from "./builds/builds.js";
export type { AppStoreConnectClientOptions } from "./utils.js";

/**
 * Creates an App Store Connect API client with `apps`, `builds`, `betaGroups`, `appStoreVersions`, `buildUploads`
 * and `provisioning` groups, all sharing one REST client that signs a token for the team's key and renews it before it ends.
 */
export function createAppStoreConnectClient(opts: AppStoreConnectClientOptions) {
	const rest = createAppStoreConnectRestClient(opts);
	return {
		apps: apps(rest),
		builds: builds(rest),
		betaGroups: betaGroups(rest),
		appStoreVersions: appStoreVersions(rest),
		buildUploads: buildUploads(rest),
		provisioning: provisioning(rest),
	};
}

/** The client `createAppStoreConnectClient` returns. */
export type AppStoreConnectClient = ReturnType<typeof createAppStoreConnectClient>;
