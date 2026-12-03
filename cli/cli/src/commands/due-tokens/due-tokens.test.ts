import type { CheckRow } from "@theholocron/kyber/ui";
import { describe, expect, it } from "vitest";

import { tokenRotationRows } from "../token-rotation/index.js";
import { dueTokens } from "./due-tokens.js";

const row = (id: string, status: CheckRow["status"], problems: string[] = []): CheckRow => ({
	id,
	title: id,
	status,
	detail: "",
	problems,
});

describe("dueTokens", () => {
	it("finds a failing row with an expiry or age problem, with its layer, provider and token", () => {
		const due = dueTokens([
			row("tokens:ci:cloudflare:HOLOCRON_CLOUDFLARE_TOKEN", "fail", ["expiry: expired on 2026-11-01"]),
			row("tokens:prod:vercel:HOLOCRON_VERCEL_TOKEN", "fail", [
				"age: 91 days old since 2026-08-01, over the 90 days allowed; rotate it",
			]),
		]);
		expect(due).toEqual([
			{
				layer: "ci",
				provider: "cloudflare",
				envName: "HOLOCRON_CLOUDFLARE_TOKEN",
				problems: ["expiry: expired on 2026-11-01"],
			},
			{
				layer: "prod",
				provider: "vercel",
				envName: "HOLOCRON_VERCEL_TOKEN",
				problems: ["age: 91 days old since 2026-08-01, over the 90 days allowed; rotate it"],
			},
		]);
	});

	it("leaves out a token that fails only for a permission, one that passes, and a row that is not a token's", () => {
		expect(
			dueTokens([
				row("tokens:ci:cloudflare:HOLOCRON_CLOUDFLARE_TOKEN", "fail", ["dns: has it and must not"]),
				row("tokens:ci:github:HOLOCRON_READ_TOKEN", "ok"),
				row("tokens:ci:github:HOLOCRON_READ_TOKEN", "skip", ["expiry: could not be read"]),
				row("tokens:cloudflare", "fail", ["expiry: x"]),
				row("other:ci:a:B", "fail", ["expiry: x"]),
			])
		).toEqual([]);
	});

	it("keeps only the rotation problems of a row that fails for several reasons", () => {
		const [one] = dueTokens([
			row("tokens:ci:a:B", "fail", ["dns: must not", "expiry: expired on 2026-11-01", "age: 100 days old"]),
		]);
		expect(one?.problems).toEqual(["expiry: expired on 2026-11-01", "age: 100 days old"]);
	});

	it("limits to the layers asked for, and takes every layer when none is given or the list is empty", () => {
		const rows = [row("tokens:ci:a:B", "fail", ["expiry: x"]), row("tokens:prod:a:B", "fail", ["expiry: x"])];
		expect(dueTokens(rows, ["prod"]).map((d) => d.layer)).toEqual(["prod"]);
		expect(dueTokens(rows).map((d) => d.layer)).toEqual(["ci", "prod"]);
		expect(dueTokens(rows, []).map((d) => d.layer)).toEqual(["ci", "prod"]);
	});

	it("reads the labels the rotation rows really write, so the two cannot drift apart", () => {
		const failing = tokenRotationRows(
			{ createdAt: "2026-01-01T00:00:00Z", expiresAt: "2026-02-01T00:00:00Z" },
			{ maxAgeDays: 90, warnDays: 14 },
			new Date("2026-11-01T00:00:00Z")
		).filter((r) => r.status === "fail");
		expect(failing.length).toBeGreaterThan(0);
		const problems = failing.map((r) => `${r.label}: ${r.detail}`);
		expect(dueTokens([row("tokens:ci:a:B", "fail", problems)])).toHaveLength(1);
	});
});
