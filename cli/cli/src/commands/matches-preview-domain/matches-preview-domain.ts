import { branchSlug } from "../branch-slug/index.js";
import type { PreviewDomainPattern } from "../preview-domain-pattern/index.js";

const SLUG = "[a-z0-9]+(?:-[a-z0-9]+)*";

/**
 * Whether `hostname` is shaped like a host the pattern makes: one label in the pattern's zone whose text fits the
 * first label (a slug where `<branch-slug>` is, the app's slug where `<app>` is, when `app` is given). It is the guard
 * in front of everything that removes or reports a domain, so a host outside the pattern is never touched.
 *
 * @param pattern - A checked pattern.
 * @param hostname - A host attached to the project or found in the zone.
 * @param app - The app folder's name, when known; without it `<app>` matches any slug.
 */
export function matchesPreviewDomain(pattern: PreviewDomainPattern, hostname: string, app?: string): boolean {
	const host = hostname.toLowerCase().replace(/\.$/, "");
	const suffix = `.${pattern.zone}`;
	if (!host.endsWith(suffix)) return false;
	const label = host.slice(0, -suffix.length);
	if (label === "" || label.includes(".")) return false;
	const appPart = app === undefined ? SLUG : branchSlug(app);
	const source = pattern.label
		.split(/(<branch-slug>|<app>)/)
		.map((part) => {
			if (part === "<branch-slug>") return SLUG;
			if (part === "<app>") return appPart;
			return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		})
		.join("");
	return new RegExp(`^${source}$`).test(label);
}
