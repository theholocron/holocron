import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { generateFlagFiles } from "./generate-flag-files.js";

type Raw = Parameters<typeof resolveConfig>[0];

const initial = { production: false, preview: true, development: true };
const web = {
	name: "web",
	path: "apps/web",
	flags: [
		{ key: "new-checkout", type: "boolean", description: "The rebuilt checkout", initial },
		{
			key: "hero-copy",
			type: "string",
			values: ["control", "short"],
			initial: { production: "control", preview: "short", development: "short" },
			fallback: "short",
		},
		{ key: "cfg", type: "json", values: [{ a: 1 }], initial: { production: { a: 1 } } },
	],
};

function make(over: Record<string, unknown> = {}, repoRoot = "/repo") {
	return generateFlagFiles({
		loaded: {
			resolved: resolveConfig({
				name: "demo",
				providers: { flags: "vercel" },
				apps: [web, { name: "docs", path: "apps/docs" }],
				...over,
			} as Raw),
			filepath: "/repo/holocron.config.ts",
		},
		repoRoot,
	});
}

describe("generateFlagFiles", () => {
	it("writes one flags.ts per app with flags, with a safe default for each flag", () => {
		const entries = make();
		expect(entries).toHaveLength(1);
		const [file] = entries;
		expect(file).toMatchObject({ kind: "file", path: "apps/web/flags.ts", step: "write feature flag reads" });
		const text = (file as { content: string }).content;
		expect(text).toContain("AUTO-GENERATED");
		expect(text).toContain('import { vercelAdapter } from "@flags-sdk/vercel";');
		expect(text).toContain('export const newCheckout = flag<boolean>({\n\tkey: "new-checkout",');
		expect(text).toContain('description: "The rebuilt checkout",');
		// the production starting value is the default, and a declared fallback wins over it
		expect(text).toContain("defaultValue: false,");
		expect(text).toContain("export const heroCopy = flag<string>({");
		expect(text).toContain('defaultValue: "short",');
		expect(text).toContain("export const cfg = flag<unknown>({");
		expect(text).toContain("defaultValue: {");
		expect((file as { note: string }).note).toContain("@flags-sdk/vercel");
	});

	it("is the same bytes every time, and carries no token", () => {
		const a = make()[0] as { content: string };
		const b = make()[0] as { content: string };
		expect(a.content).toBe(b.content);
		expect(a.content).not.toMatch(/token|secret|FLAGS_SDK_KEY/i);
	});

	it("writes into src/ when the app has one", () => {
		const root = mkdtempSync(join(tmpdir(), "flags-"));
		mkdirSync(join(root, "apps/web/src"), { recursive: true });
		expect(make({}, root)[0]).toMatchObject({ path: "apps/web/src/flags.ts" });
	});

	it("names clashing and awkward keys apart, and keeps a comment from closing early", () => {
		const entries = make({
			apps: [
				{
					name: "web",
					path: "apps/web",
					flags: [
						{ key: "a-b", type: "boolean", initial },
						{ key: "a_b", type: "boolean", initial },
						{ key: "2fa", type: "boolean", description: "ends */ here", initial },
						{ key: "-", type: "boolean", initial },
					],
				},
			],
		});
		const text = (entries[0] as { content: string }).content;
		expect(text).toContain("export const aB = ");
		expect(text).toContain("export const aB2 = ");
		expect(text).toContain("export const _2fa = ");
		expect(text).toContain("export const _ = ");
		expect(text).toContain("/** ends * / here */");
	});

	it("writes nothing when no app declares flags", () => {
		expect(make({ apps: [{ name: "web", path: "w" }] })).toEqual([]);
		expect(make({ apps: undefined })).toEqual([]);
	});

	it("skips with the reason for a provider it has no generator for, and for none", () => {
		expect(make({ providers: { flags: "posthog" } })).toEqual([
			expect.objectContaining({ kind: "skip", message: expect.stringContaining("`posthog`") }),
		]);
		expect(make({ providers: {} })).toEqual([
			expect.objectContaining({ kind: "skip", message: "no `flags` provider is configured" }),
		]);
	});
});
