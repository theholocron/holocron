import { type AscResource, IncompleteAscListError, listAll } from "../jsonapi.js";
import type { RestClient } from "../utils.js";

interface BundleIdAttributes {
	identifier?: string;
}

interface CertificateAttributes {
	certificateType?: string;
}

const DISTRIBUTION_TYPES = new Set(["DISTRIBUTION", "IOS_DISTRIBUTION", "MAC_APP_DISTRIBUTION"]);

/** Read-only access to the team's registered identifiers and distribution certificate metadata. */
export function provisioning(rest: RestClient) {
	return {
		/** Whether exactly one registered identifier matches, not a prefix or wildcard. */
		async hasBundleId(bundleId: string): Promise<boolean> {
			const resources = await listAll<AscResource<BundleIdAttributes>>(rest, "/v1/bundleIds", {
				"filter[identifier]": bundleId,
				"fields[bundleIds]": "identifier",
				limit: "200",
			});
			return resources.filter((resource) => resource.attributes?.identifier === bundleId).length === 1;
		},
		/**
		 * Read distribution certificate metadata without requesting certificate content.
		 * An empty list still establishes read access, not signing readiness.
		 */
		async readDistributionCertificates(): Promise<void> {
			const certificates = await listAll<AscResource<CertificateAttributes>>(rest, "/v1/certificates", {
				"filter[certificateType]": [...DISTRIBUTION_TYPES].join(","),
				"fields[certificates]": "certificateType",
				limit: "200",
			});
			for (const certificate of certificates) {
				const type = certificate?.attributes?.certificateType;
				if (typeof type !== "string" || !DISTRIBUTION_TYPES.has(type)) {
					throw new IncompleteAscListError(
						"App Store Connect returned incomplete distribution certificate metadata"
					);
				}
			}
		},
	};
}
