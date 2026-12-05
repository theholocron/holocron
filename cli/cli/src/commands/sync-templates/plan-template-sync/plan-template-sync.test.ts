import { describe, expect, it } from "vitest";

import { blobSha } from "../blob-sha/index.js";
import type { TemplateFile } from "../template-files/index.js";
import { planTemplateSync } from "./plan-template-sync.js";

const file = (path: string, content: string, mode: TemplateFile["mode"] = "100644"): TemplateFile => ({
	path,
	mode,
	content: Buffer.from(content),
});
const entry = (path: string, content: string, mode: "100644" | "100755" | "120000" = "100644") => ({
	path,
	mode,
	sha: blobSha(Buffer.from(content)),
});

describe("planTemplateSync", () => {
	it("lists only the difference: create, update and remove, with the changes for one commit", () => {
		const plan = planTemplateSync({
			files: [file("same.md", "s"), file("changed.md", "new"), file("fresh.md", "f")],
			remote: [entry("same.md", "s"), entry("changed.md", "old"), entry("gone.md", "g")],
		});
		expect(plan.create).toEqual(["fresh.md"]);
		expect(plan.update).toEqual(["changed.md"]);
		expect(plan.remove).toEqual(["gone.md"]);
		expect(plan.modes).toEqual([]);
		expect(plan.changes).toEqual([
			{ path: "changed.md", mode: "100644", content: Buffer.from("new") },
			{ path: "fresh.md", mode: "100644", content: Buffer.from("f") },
			{ path: "gone.md", remove: true },
		]);
	});

	it("is empty when the repo already equals the folder, binary and symlink included", () => {
		const bin = Buffer.from([0, 255, 1]);
		const plan = planTemplateSync({
			files: [
				file("a.md", "a"),
				file("run.sh", "#!/bin/sh", "100755"),
				file("CLAUDE.md", "AGENTS.md", "120000"),
				{ path: "logo.png", mode: "100644", content: bin },
			],
			remote: [
				entry("a.md", "a"),
				entry("run.sh", "#!/bin/sh", "100755"),
				entry("CLAUDE.md", "AGENTS.md", "120000"),
				{ path: "logo.png", mode: "100644", sha: blobSha(bin) },
			],
		});
		expect(plan).toEqual({ changes: [], create: [], update: [], remove: [], modes: [] });
	});

	it("replaces a file whose content is the same and whose mode changed (the exec bit)", () => {
		const plan = planTemplateSync({
			files: [file("run.sh", "x", "100755")],
			remote: [entry("run.sh", "x", "100644")],
		});
		expect(plan.update).toEqual(["run.sh"]);
		expect(plan.modes).toEqual([{ path: "run.sh", from: "100644", to: "100755" }]);
	});

	it("replaces a regular file that became a symlink, and the reverse", () => {
		const plan = planTemplateSync({
			files: [file("CLAUDE.md", "AGENTS.md", "120000"), file("AGENTS.md", "rules")],
			remote: [entry("CLAUDE.md", "AGENTS.md", "100644"), entry("AGENTS.md", "rules", "120000")],
		});
		expect(plan.update).toEqual(["CLAUDE.md", "AGENTS.md"]);
		expect(plan.modes).toEqual([
			{ path: "CLAUDE.md", from: "100644", to: "120000" },
			{ path: "AGENTS.md", from: "120000", to: "100644" },
		]);
	});

	it("lists a new executable or symlink in the modes, and a new plain file not", () => {
		const plan = planTemplateSync({
			files: [file("bin/run.sh", "x", "100755"), file("CLAUDE.md", "AGENTS.md", "120000"), file("a.md", "a")],
			remote: [],
		});
		expect(plan.create).toEqual(["bin/run.sh", "CLAUDE.md", "a.md"]);
		expect(plan.modes).toEqual([
			{ path: "bin/run.sh", to: "100755" },
			{ path: "CLAUDE.md", to: "120000" },
		]);
	});

	it("removes the old path and creates the new one for a rename, and sorts the removals", () => {
		const plan = planTemplateSync({
			files: [file("docs/new-name.md", "same")],
			remote: [entry("z.md", "z"), entry("docs/old-name.md", "same"), entry("a/b/c.md", "c")],
		});
		expect(plan.create).toEqual(["docs/new-name.md"]);
		expect(plan.remove).toEqual(["a/b/c.md", "docs/old-name.md", "z.md"]);
		expect(plan.changes.map((c) => c.path)).toEqual(["docs/new-name.md", "a/b/c.md", "docs/old-name.md", "z.md"]);
	});
});
