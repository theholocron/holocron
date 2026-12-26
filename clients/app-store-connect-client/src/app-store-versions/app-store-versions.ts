import type { AscPlatform } from "../builds/builds.js";
import { type AscResource, listAll } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

/** The state of a version that is still being prepared: the one a person can change. */
const DRAFT_STATE = "PREPARE_FOR_SUBMISSION";

/** An App Store version of an app: the page a build is attached to before it is submitted for review. */
export interface AscAppStoreVersion {
	/** The version's id. */
	id: string;
	/** The version number shown in the store (`1.2.0`). */
	versionString: string;
	/** Which platform it is for. */
	platform: AscPlatform;
	/** Where it is (`PREPARE_FOR_SUBMISSION`, `WAITING_FOR_REVIEW`, `READY_FOR_SALE`, ...). */
	state: string;
}

interface VersionAttributes {
	versionString?: string;
	platform?: AscPlatform;
	appStoreState?: string;
}

const toVersion = (resource: AscResource<VersionAttributes>): AscAppStoreVersion => ({
	id: resource.id,
	versionString: resource.attributes?.versionString ?? "",
	platform: resource.attributes?.platform ?? "IOS",
	state: resource.attributes?.appStoreState ?? "",
});

export function appStoreVersions(rest: RestClient) {
	const list = async (appId: string, query: Record<string, string> = {}): Promise<AscAppStoreVersion[]> =>
		(
			await listAll<AscResource<VersionAttributes>>(
				rest,
				`/v1/apps/${encodeURIComponent(appId)}/appStoreVersions`,
				{ limit: "50", ...query }
			)
		).map(toVersion);

	return {
		/** Every App Store version of an app (`GET /v1/apps/{id}/appStoreVersions`), every page. */
		list,

		/** The platforms an app has a version for, so a config that names a platform the app lacks can be told. */
		async platforms(appId: string): Promise<AscPlatform[]> {
			return [...new Set((await list(appId)).map((version) => version.platform))];
		},

		/** The version of a platform that is still being prepared, or `undefined` when there is none. */
		async findDraft(appId: string, platform: AscPlatform): Promise<AscAppStoreVersion | undefined> {
			const drafts = await list(appId, { "filter[platform]": platform, "filter[appStoreState]": DRAFT_STATE });
			return drafts[0];
		},

		/** Makes a version to prepare (`POST /v1/appStoreVersions`). Apple refuses a second one while another is being prepared. */
		async createDraft(appId: string, platform: AscPlatform, versionString: string): Promise<AscAppStoreVersion> {
			const created = await rest.request<{ data: AscResource<VersionAttributes> }>("/v1/appStoreVersions", {
				method: "POST",
				body: {
					data: {
						type: "appStoreVersions",
						attributes: { platform, versionString },
						relationships: { app: { data: { type: "apps", id: appId } } },
					},
				},
			});
			return toVersion(created.data);
		},

		/** Attaches a build to a version (`PATCH /v1/appStoreVersions/{id}/relationships/build`). It does not submit anything. */
		async attachBuild(versionId: string, buildId: string): Promise<void> {
			await rest.request<undefined>(`/v1/appStoreVersions/${encodeURIComponent(versionId)}/relationships/build`, {
				method: "PATCH",
				body: { data: { type: "builds", id: buildId } },
				expectNoContent: true,
			});
		},
	};
}
