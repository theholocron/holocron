import { ConfigError } from "@theholocron/kyber/config";

import { branchSlug } from "../branch-slug/index.js";
import { MAX_HOSTNAME, MAX_LABEL, type PreviewDomainPattern } from "../preview-domain-pattern/index.js";

/** The room a slug needs at least to stay readable. */
const MIN_SLUG = 10;

/**
 * The host a pull request's preview gets: the pattern with the branch's slug (and the app's name) put in. The slug is
 * cut, with a hash of the branch on its end, to keep the first label within 63 characters and the host within 253.
 *
 * @param pattern - A checked pattern.
 * @param input - The branch of the pull request and the app folder's name.
 * @throws {ConfigError} When the pattern has `<app>` and no app is named, or its other text leaves no room for a slug.
 */
export function previewHostname(pattern: PreviewDomainPattern, input: { branch: string; app?: string }): string {
	let withApp = pattern.label;
	if (pattern.label.includes("<app>")) {
		if (!input.app) throw new ConfigError(`${pattern.pattern}: the pattern has <app>, and no app was named`);
		withApp = pattern.label.replace("<app>", branchSlug(input.app, MAX_LABEL));
	}
	const room =
		Math.min(MAX_LABEL, MAX_HOSTNAME - pattern.zone.length - 1) - (withApp.length - "<branch-slug>".length);
	if (room < MIN_SLUG) {
		throw new ConfigError(
			`${pattern.pattern}: with app "${input.app}" there is no room for a branch name in a 63-character label`
		);
	}
	return `${withApp.replace("<branch-slug>", branchSlug(input.branch, room))}.${pattern.zone}`;
}
