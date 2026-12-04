import { describe, expect, it } from "vitest";

import { planTemplateSync } from "./plan-template-sync.js";

describe("planTemplateSync", () => {
	it("lists only the difference: create, update and remove", async () => {
		const remote: Record<string, string> = { "same.md": "s", "changed.md": "old", "gone.md": "g" };
		const plan = await planTemplateSync({
			files: { "same.md": "s", "changed.md": "new", "fresh.md": "f" },
			remotePaths: Object.keys(remote),
			read: async (p) => (p in remote ? { content: remote[p]!, version: `v-${p}` } : null),
		});
		expect(plan).toEqual({
			create: ["fresh.md"],
			update: [{ path: "changed.md", version: "v-changed.md" }],
			remove: ["gone.md"],
		});
	});

	it("creates a file the list showed but a read no longer finds", async () => {
		const plan = await planTemplateSync({ files: { "a.md": "a" }, remotePaths: ["a.md"], read: async () => null });
		expect(plan.create).toEqual(["a.md"]);
	});

	it("is empty when the repo already equals the folder", async () => {
		const plan = await planTemplateSync({
			files: { "a.md": "a" },
			remotePaths: ["a.md"],
			read: async () => ({ content: "a", version: "1" }),
		});
		expect(plan).toEqual({ create: [], update: [], remove: [] });
	});
});
