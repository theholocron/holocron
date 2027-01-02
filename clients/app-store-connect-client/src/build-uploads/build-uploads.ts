import type { AscPlatform } from "../builds/builds.js";
import { type AscResource, listHistory } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

/** A build upload: Apple's record of a build that was sent, before it becomes a build. Read only here. */
export interface AscBuildUpload {
	/** The upload's id. */
	id: string;
	/** The version the app was archived with (`CFBundleShortVersionString`). */
	version: string;
	/** The build number (`CFBundleVersion`). */
	buildNumber: string;
	/** Which platform it is for, when the provider identifies a known platform. */
	platform?: AscPlatform;
	/** Where Apple is with it (`AWAITING_UPLOAD`, `PROCESSING`, `FAILED`, `COMPLETE`), when it says. */
	state: string;
}

interface UploadAttributes {
	cfBundleShortVersionString?: string;
	cfBundleVersion?: string;
	platform?: unknown;
	state?: string | { state?: unknown };
}

const toUpload = (resource: AscResource<UploadAttributes>): AscBuildUpload => {
	const platform = resource.attributes?.platform;
	const state = resource.attributes?.state;
	const decodedState = typeof state === "string" ? state : state?.state;
	return {
		id: resource.id,
		version: resource.attributes?.cfBundleShortVersionString ?? "",
		buildNumber: resource.attributes?.cfBundleVersion ?? "",
		...(platform === "IOS" || platform === "MAC_OS" || platform === "TV_OS" || platform === "VISION_OS"
			? { platform }
			: {}),
		state: typeof decodedState === "string" ? decodedState : "",
	};
};

export function buildUploads(rest: RestClient) {
	return {
		/** The uploads Apple has for an app (`GET /v1/apps/{id}/buildUploads`), every page. */
		async list(appId: string): Promise<AscBuildUpload[]> {
			const uploads = await listHistory<AscResource<UploadAttributes>>(
				rest,
				`/v1/apps/${encodeURIComponent(appId)}/buildUploads`,
				{ limit: "50" }
			);
			return uploads.map(toUpload);
		},

		/** One upload (`GET /v1/buildUploads/{id}`). */
		async get(uploadId: string): Promise<AscBuildUpload> {
			const page = await rest.request<{ data: AscResource<UploadAttributes> }>(
				`/v1/buildUploads/${encodeURIComponent(uploadId)}`
			);
			return toUpload(page.data);
		},
	};
}
