import { upsertManagedBlock } from "@theholocron/git-utils";

import type { ScreenshotBlockInput, ScreenshotRow } from "./screenshot-block.type.js";

/** The line that opens the block in a pull request body. */
export const SCREENSHOT_BLOCK_START = "<!-- holocron:screenshots -->";
/** The line that closes it. */
export const SCREENSHOT_BLOCK_END = "<!-- /holocron:screenshots -->";

/** The address of a committed file as an image: GitHub redirects `?raw=true` to the bytes for a signed-in member. */
const imageUrl = (repo: string, sha: string, file: string): string =>
	`https://github.com/${repo}/blob/${sha}/${encodeURI(file)}?raw=true`;

const image = (repo: string, sha: string, row: ScreenshotRow): string =>
	`<img src="${imageUrl(repo, sha, row.file)}" width="320" alt="${row.app} ${encodeURI(row.path)}">`;

/**
 * The lines of the block: a heading that counts the pages and, when any changed, a table of them. A page that did not
 * change is counted and left out. The table is the last thing in the block, because a plain line after a table would
 * be read as one more row.
 *
 * @returns Non-blank lines, ready for {@link applyScreenshotBlock}.
 */
export function renderScreenshotBlock(input: ScreenshotBlockInput): string[] {
	const changed = input.rows.filter((row) => row.change !== "unchanged");
	const unchanged = input.rows.length - changed.length;
	if (changed.length === 0) {
		return [`## Screenshots (none changed, ${unchanged} unchanged)`];
	}
	const heading = `## Screenshots (${changed.length} changed${unchanged > 0 ? `, ${unchanged} unchanged` : ""})`;
	const before = input.showBefore === true;
	const lines = [heading, before ? "| Page | Before | After |" : "| Page | Screenshot |"];
	lines.push(before ? "| --- | --- | --- |" : "| --- | --- |");
	for (const row of changed) {
		const page = `\`${row.app}\` \`${row.path}\``;
		const after = image(input.repo, input.headSha, row);
		lines.push(
			before
				? `| ${page} | ${row.change === "new" ? "_new_" : image(input.repo, input.baseSha, row)} | ${after} |`
				: `| ${page} | ${after} |`
		);
	}
	return lines;
}

/**
 * The pull request body with the block put in: replaced where it is, else added after the text. Everything a person wrote
 * stays as it is, and a second run with the same lines changes nothing.
 */
export function applyScreenshotBlock(body: string, lines: readonly string[]): string {
	return upsertManagedBlock(body, { start: SCREENSHOT_BLOCK_START, end: SCREENSHOT_BLOCK_END, lines });
}
