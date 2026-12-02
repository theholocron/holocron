import type { ReleasedPackage } from "../released-packages/index.js";

/** The page of one version of a package on npm. */
export function npmVersionUrl(pkg: Pick<ReleasedPackage, "name" | "version">): string {
	return `https://www.npmjs.com/package/${pkg.name}/v/${pkg.version}`;
}

/** Markdown characters in a name or version, written so they cannot change the formatting of the link text. */
const MARKDOWN = /[\\`*_~|<>[\]]/g;

/**
 * One package of a release as a list item that links to its version on npm: `- [name version](url)`. Consecutive lines
 * make one list in Discord, and a line is one whole item, so a message is never cut inside a link.
 */
export function packageLine(pkg: ReleasedPackage): string {
	const text = `${pkg.name} ${pkg.version}`.replace(MARKDOWN, "\\$&");
	return `- [${text}](${npmVersionUrl(pkg)})`;
}
