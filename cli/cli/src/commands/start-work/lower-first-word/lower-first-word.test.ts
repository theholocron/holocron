import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { workTitle } from "../work-title/index.js";
import { lowerFirstWord } from "./lower-first-word.js";

describe("lowerFirstWord", () => {
	it("lower-cases a first capital letter, whether the word is plain, a single letter, a name or an acronym", () => {
		expect(lowerFirstWord("Add the thing")).toBe("add the thing");
		expect(lowerFirstWord("A repo made from a template")).toBe("a repo made from a template");
		expect(lowerFirstWord("Fix, then more")).toBe("fix, then more");
		expect(lowerFirstWord("Add")).toBe("add");
		expect(lowerFirstWord("CodeQL runs")).toBe("codeQL runs");
		expect(lowerFirstWord("PR titles are checked")).toBe("pR titles are checked");
	});

	it("leaves a subject that starts with a digit or a lower-case letter alone", () => {
		expect(lowerFirstWord("1Password reads it")).toBe("1Password reads it");
		expect(lowerFirstWord("2 things")).toBe("2 things");
		expect(lowerFirstWord("already lower")).toBe("already lower");
		expect(lowerFirstWord("")).toBe("");
	});
});

describe("the first commit's subject against the repository's commitlint rules", () => {
	const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../..");
	const lint = (message: string): string | undefined => {
		try {
			execFileSync(
				resolve(root, "node_modules/.bin/commitlint"),
				["--config", resolve(root, "commitlint.config.ts")],
				{
					cwd: root,
					input: message,
					stdio: ["pipe", "pipe", "pipe"],
				}
			);
			return undefined;
		} catch (e) {
			return String((e as { stdout?: Buffer }).stdout ?? e);
		}
	};

	it.each([
		"A repo made from a template has no secrets",
		"Add the thing",
		"CodeQL alerts are ignored",
		"PR titles are checked",
		"1Password items go missing",
		"already lower-case",
	])("passes for the issue title %s", (issueTitle) => {
		const { title } = workTitle({ issueTitle, kind: "bug" });
		expect(lint(`${title}\n\nRefs #1\n`)).toBeUndefined();
	});
});
