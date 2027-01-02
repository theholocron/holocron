import { type AscResource, listAll } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

/** A TestFlight group of an app. */
export interface AscBetaGroup {
	/** The group's id. */
	id: string;
	/** The group's name. */
	name: string;
	/** Whether it is an internal group: members of the team, whose builds need no review by Apple. */
	isInternal: boolean;
}

interface BetaGroupAttributes {
	name?: string;
	isInternalGroup?: boolean;
}

export function betaGroups(rest: RestClient) {
	return {
		/** The TestFlight groups of an app (`GET /v1/apps/{id}/betaGroups`), every page. */
		async list(appId: string): Promise<AscBetaGroup[]> {
			const groups = await listAll<AscResource<BetaGroupAttributes>>(
				rest,
				`/v1/apps/${encodeURIComponent(appId)}/betaGroups`,
				{ limit: "50" }
			);
			return groups.map((group) => ({
				id: group.id,
				name: group.attributes?.name ?? "",
				isInternal: group.attributes?.isInternalGroup ?? false,
			}));
		},

		/** Read every page of builds in the group, and confirm the exact build ID. */
		async hasBuild(groupId: string, buildId: string): Promise<boolean> {
			const builds = await listAll<AscResource>(rest, `/v1/betaGroups/${encodeURIComponent(groupId)}/builds`, {
				"fields[builds]": "version",
				limit: "200",
			});
			return builds.some((build) => build.id === buildId);
		},

		/**
		 * Adds a build to a group (`POST /v1/betaGroups/{id}/relationships/builds`). Adding a build the group already has is
		 * not an error. An external group needs Apple's review of the build, which this does not ask for.
		 */
		async addBuild(groupId: string, buildId: string): Promise<void> {
			await rest.request<undefined>(`/v1/betaGroups/${encodeURIComponent(groupId)}/relationships/builds`, {
				method: "POST",
				body: { data: [{ type: "builds", id: buildId }] },
				expectNoContent: true,
			});
		},
	};
}
