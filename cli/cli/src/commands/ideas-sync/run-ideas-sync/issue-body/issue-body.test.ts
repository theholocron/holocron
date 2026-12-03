import { describe, expect, it } from "vitest";

import { ideaMarker, issueBody } from "./issue-body.js";

describe("issueBody", () => {
	it("puts the footer after the text and keeps the idea line and marker last", () => {
		const body = issueBody(
			{ key: "sub/idea.md", title: "T", body: "\nText\n", status: "x", attachments: [] },
			"2026-11-30"
		);
		expect(body).toBe(
			"Text\n\n---\nFiled from Obsidian: note `sub/idea.md`, 2026-11-30\n\nFiled from idea: T\n<!-- holocron:idea sub/idea.md -->"
		);
		expect(body.endsWith(ideaMarker("sub/idea.md"))).toBe(true);
	});

	it("names the vault in the footer when the provider knows it", () => {
		const body = issueBody(
			{ key: "idea.md", title: "T", body: "Text", status: "x", vault: "The Holocron", attachments: [] },
			"2026-11-30"
		);
		expect(body).toContain("Filed from Obsidian: vault `The Holocron`, note `idea.md`, 2026-11-30\n");
	});
});
