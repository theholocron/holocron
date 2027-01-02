import { type AscResource, listHistory } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

/** The platforms App Store Connect names (`IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`). */
export type AscPlatform = "IOS" | "MAC_OS" | "TV_OS" | "VISION_OS";

/** Where Apple is with a build it received. `VALID` is the one that can be tested or submitted. */
export type AscProcessingState = "PROCESSING" | "FAILED" | "INVALID" | "VALID";

/** A build Apple has received. */
export interface AscBuild {
	/** The build's id. */
	id: string;
	/** The build number, the `CFBundleVersion` the app was archived with. */
	version: string;
	/** Whether Apple has finished processing it. */
	processingState: AscProcessingState;
	/** When it was uploaded, an ISO 8601 time, when Apple says. */
	uploadedDate?: string;
	/** Whether it has expired (a TestFlight build lasts 90 days). */
	expired: boolean;
}

interface BuildAttributes {
	version?: string;
	processingState?: AscProcessingState;
	uploadedDate?: string;
	expired?: boolean;
}

const toBuild = (resource: AscResource<BuildAttributes>): AscBuild => ({
	id: resource.id,
	version: resource.attributes?.version ?? "",
	processingState: resource.attributes?.processingState ?? "PROCESSING",
	...(resource.attributes?.uploadedDate ? { uploadedDate: resource.attributes.uploadedDate } : {}),
	expired: resource.attributes?.expired ?? false,
});

/**
 * Compares two build numbers as the dotted numbers they are, so `10` is after `9` and `1.2.10` after `1.2.9`. A part that
 * is not a number counts as 0.
 */
export function compareBuildNumbers(a: string, b: string): number {
	const left = a.split(".").map((part) => Number.parseInt(part, 10) || 0);
	const right = b.split(".").map((part) => Number.parseInt(part, 10) || 0);
	for (let i = 0; i < Math.max(left.length, right.length); i++) {
		const difference = (left[i] ?? 0) - (right[i] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}

export function builds(rest: RestClient) {
	const list = async (appId: string, platform?: AscPlatform): Promise<AscBuild[]> =>
		(
			await listHistory<AscResource<BuildAttributes>>(rest, "/v1/builds", {
				"filter[app]": appId,
				sort: "-uploadedDate",
				limit: "50",
				...(platform ? { "filter[preReleaseVersion.platform]": platform } : {}),
			})
		).map(toBuild);

	return {
		/**
		 * The builds of an app, newest first (`GET /v1/builds?filter[app]=<id>`), every page. With a platform, only that
		 * platform's.
		 */
		list,

		/**
		 * The highest build number Apple has for an app, or `undefined` when it has none. A release uses the next one for its
		 * archive. Callers must serialize publishers for the same bundle across machines.
		 */
		async latestNumber(appId: string, platform?: AscPlatform): Promise<string | undefined> {
			const numbers = (await list(appId, platform))
				.map((build) => build.version)
				.filter((version) => version !== "");
			return numbers.sort(compareBuildNumbers).at(-1);
		},

		/** One build (`GET /v1/builds/{id}`), for its processing state. */
		async get(buildId: string): Promise<AscBuild> {
			const page = await rest.request<{ data: AscResource<BuildAttributes> }>(
				`/v1/builds/${encodeURIComponent(buildId)}`
			);
			return toBuild(page.data);
		},
	};
}
