import type { IdeaRecord } from "../../../../plugin/index.js";

/**
 * The hidden line that ties an issue to its note. A later run looks for it before it creates an issue, so a note whose
 * `issue:` could not be written is not filed twice.
 */
export const ideaMarker = (key: string): string => `<!-- holocron:idea ${key} -->`;

/**
 * The issue's body: the idea's text, a footer saying it came from Obsidian (the vault's name when the provider knows
 * it, the note's path inside the ideas folder and the day it was filed, never a folder's own path), the line that
 * traces the issue to its idea, and the hidden marker, which stays last.
 */
export function issueBody(idea: IdeaRecord, filedOn: string): string {
	const vault = idea.vault === undefined ? "" : `vault \`${idea.vault}\`, `;
	return [
		idea.body.trim(),
		"",
		"---",
		`Filed from Obsidian: ${vault}note \`${idea.key}\`, ${filedOn}`,
		"",
		`Filed from idea: ${idea.title}`,
		ideaMarker(idea.key),
	].join("\n");
}
