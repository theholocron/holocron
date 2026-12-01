/** The first Node that npm's `npm stage` supports. */
export const MIN_STAGE_NODE_VERSION = "22.14.0";

/** True when the `node --version` output (`v22.14.0`) names 22.14.0 or later. */
export function nodeVersionSupportsStage(output: string): boolean {
	const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(output.trim());
	if (!match) return false;
	const [major, minor] = [Number(match[1]), Number(match[2])];
	return major > 22 || (major === 22 && minor >= 14);
}
