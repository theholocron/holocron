import { type AscList, type AscResource } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

/** An app in App Store Connect. */
export interface AscApp {
	/** The app's id in App Store Connect (not its bundle ID). */
	id: string;
	/** The app's name. */
	name: string;
	/** The bundle ID the app was made for. */
	bundleId: string;
}

interface AppAttributes {
	name?: string;
	bundleId?: string;
}

export function apps(rest: RestClient) {
	return {
		/**
		 * Finds the app made for a bundle ID (`GET /v1/apps?filter[bundleId]=<id>`), or `undefined` when the team has none.
		 * The filter matches the whole ID, so a bundle ID that merely starts the same never matches.
		 */
		async findByBundleId(bundleId: string): Promise<AscApp | undefined> {
			const page = await rest.request<AscList<AscResource<AppAttributes>>>("/v1/apps", {
				query: { "filter[bundleId]": bundleId, limit: "5" },
			});
			const found = (page.data ?? []).find((app) => app.attributes?.bundleId === bundleId);
			return found
				? { id: found.id, name: found.attributes?.name ?? "", bundleId: found.attributes?.bundleId ?? bundleId }
				: undefined;
		},
	};
}
