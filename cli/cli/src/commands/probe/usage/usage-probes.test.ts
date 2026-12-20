import { describe, expect, it, vi } from "vitest";

import type { ProbeContext, ProbeRow, ReadUsage, UsageData, UsageRange } from "../../../plugin/index.js";
import { USAGE_FLAGS, usageProbes } from "./usage-probes.js";

const NOW = new Date("2026-12-10T12:00:00Z");
const DATA: UsageData = {
	currency: "USD",
	charges: [
		{ service: "Build CPU Minutes", day: "2026-11-30", cost: 1.5 },
		{ service: "Fast Data Transfer", day: "2026-11-30", cost: 0.25 },
		{ service: "Build CPU Minutes", day: "2026-12-01", cost: 2 },
	],
};

function run(over: { readers?: Map<string, ReadUsage>; args?: string[] } = {}) {
	const out: string[] = [];
	const rows: ProbeRow[] = [];
	const probes = usageProbes(
		() => over.readers ?? new Map(),
		(line) => out.push(line),
		() => NOW
	);
	const ctx = { args: over.args ?? [], say: (row: ProbeRow) => rows.push(row) } as unknown as ProbeContext;
	return { done: probes.vercel!.run(ctx), out, rows };
}

describe("usageProbes", () => {
	it("has one read-only probe per provider flag", () => {
		const probes = usageProbes(() => new Map());
		expect(Object.keys(probes)).toEqual([...USAGE_FLAGS]);
		expect(probes.vercel!.writes).toBe(false);
	});

	it("prints the tables for the default period and reports ok", async () => {
		const read = vi.fn(async () => DATA);
		const { done, out, rows } = run({ readers: new Map([["vercel", read]]) });
		await done;
		expect(read).toHaveBeenCalledWith({ since: "2026-11-10T12:00:00.000Z", until: NOW.toISOString() });
		const text = out.join("\n");
		expect(text).toContain("vercel by service");
		expect(text).toContain("vercel by day");
		expect(text).toContain("2026-11-30");
		expect(text).toContain("total  3.75 USD");
		expect(rows).toEqual([{ status: "ok", label: "vercel", detail: "3 charges, printed above" }]);
	});

	it("prints one JSON document with --json and no rows", async () => {
		const { done, out, rows } = run({
			readers: new Map([["vercel", async () => DATA]]),
			args: ["--json", "--since", "2026-11-01"],
		});
		await done;
		expect(rows).toEqual([]);
		const parsed = JSON.parse(out.join("\n")) as Record<string, unknown>;
		expect(parsed).toMatchObject({
			provider: "vercel",
			currency: "USD",
			since: "2026-11-01T00:00:00.000Z",
			total: 3.75,
			byService: [
				{ name: "Build CPU Minutes", cost: 3.5 },
				{ name: "Fast Data Transfer", cost: 0.25 },
			],
			byDay: [
				{ name: "2026-11-30", cost: 1.75 },
				{ name: "2026-12-01", cost: 2 },
			],
		});
	});

	it("says so when there are no charges", async () => {
		const { done, out, rows } = run({
			readers: new Map([["vercel", async () => ({ currency: "USD", charges: [] })]]),
		});
		await done;
		expect(out).toEqual([]);
		expect(rows).toEqual([{ status: "info", label: "vercel", detail: "no charges in this period" }]);
	});

	it("fails when no plugin reports usage for the provider", async () => {
		const { done, rows } = run();
		await done;
		expect(rows).toMatchObject([{ status: "fail", label: "vercel" }]);
	});

	it("rejects a bad argument before it reads anything", async () => {
		const read = vi.fn(async () => DATA);
		const { done } = run({ readers: new Map([["vercel", read]]), args: ["--nope"] });
		await expect(done).rejects.toThrow('unknown option "--nope"');
		expect(read).not.toHaveBeenCalled();
	});

	it("reads no words from a context that has none", async () => {
		const read = vi.fn(async () => ({ currency: "USD", charges: [] }));
		const probes = usageProbes(
			() => new Map([["vercel", read]]),
			() => {},
			() => NOW
		);
		await probes.vercel!.run({ say: () => {} } as unknown as ProbeContext);
		expect(read).toHaveBeenCalledWith({ since: "2026-11-10T12:00:00.000Z", until: NOW.toISOString() });
	});

	it("prints to the console by default and reads the clock by default", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		const read = vi.fn(async (_range: UsageRange) => DATA);
		const probes = usageProbes(() => new Map([["vercel", read]]));
		await probes.vercel!.run({ args: [], say: () => {} } as unknown as ProbeContext);
		expect(log).toHaveBeenCalled();
		expect(new Date(read.mock.calls[0]![0].until).getTime()).toBeGreaterThan(Date.now() - 60_000);
		log.mockRestore();
	});
});
