/** The first npm CLI that has `npm stage publish`. */
export const MIN_STAGE_NPM_VERSION = "11.15.0";

/** True when the `npm --version` output names a release of 11.15.0 or later (a prerelease suffix is ignored). */
export function npmVersionSupportsStage(output: string): boolean {
	const match = /^(\d+)\.(\d+)\.(\d+)/.exec(output.trim());
	if (!match) return false;
	const [major, minor] = [Number(match[1]), Number(match[2])];
	return major > 11 || (major === 11 && minor >= 15);
}
