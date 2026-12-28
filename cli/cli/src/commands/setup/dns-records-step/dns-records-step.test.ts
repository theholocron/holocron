import { describe, expect, it, vi } from "vitest";

import type { Dns, PluginLoader } from "../../../plugin/index.js";
import { dnsRecordsStep } from "./dns-records-step.js";

const LIST = JSON.stringify([
	{ type: "CNAME", name: "status.example.dev", value: "target.example.net", note: "Checkly dashboard" },
	{ type: "TXT", name: "_v.example.dev", value: "proof", proxied: true },
]);
const io = (text: string | null) => ({ read: async () => text, write: async () => undefined });

function fakes(opts: { withDns?: boolean; upsert?: (d: string, r: unknown) => Promise<unknown> } = {}) {
	const upsert = vi.fn(opts.upsert ?? (async (_d: string, r: unknown) => r));
	const loader = {
		has: (key: string) => key === "dns" && opts.withDns !== false,
		get: () => ({ upsertRecord: upsert, listRecords: async () => [] }) as unknown as Dns,
	} as unknown as PluginLoader;
	return { loader, upsert };
}

type Held = { type: string; name: string; content: string };

/** A zone that behaves like the real provider: an upsert updates the first record of that type and name. */
function zone(initial: Held[], opts: { canAdd: boolean }) {
	const records = initial.map((r) => ({ ...r }));
	const upsertRecord = vi.fn(async (_d: string, r: Held) => {
		const at = records.findIndex((h) => h.type === r.type && h.name === r.name);
		if (at === -1) records.push({ type: r.type, name: r.name, content: r.content });
		else records[at] = { type: r.type, name: r.name, content: r.content };
		return r;
	});
	const addRecord = vi.fn(async (_d: string, r: Held) => {
		const has = records.some(
			(h) => h.type === r.type && h.name === r.name && h.content.replace(/"/g, "") === r.content.replace(/"/g, "")
		);
		if (!has) records.push({ type: r.type, name: r.name, content: r.content });
		return r;
	});
	const dns = {
		providerName: "fake",
		listRecords: async () => records.map((r) => ({ ...r })),
		upsertRecord,
		...(opts.canAdd ? { addRecord } : {}),
	} as unknown as Dns;
	const loader = { has: () => true, get: () => dns } as unknown as PluginLoader;
	return { loader, records, upsertRecord, addRecord };
}

const ONE_TXT = JSON.stringify([{ type: "TXT", name: "_v.example.dev", value: "new" }]);

describe("dnsRecordsStep", () => {
	it("makes each listed record through the dns provider, DNS only unless the entry is proxied", async () => {
		const { loader, upsert } = fakes();
		const steps = await dnsRecordsStep(loader, "/r", false, io(LIST));
		expect(steps.map((s) => [s.step, s.status, s.message])).toEqual([
			["dns CNAME status.example.dev", "ok", "made (DNS only): Checkly dashboard"],
			["dns TXT _v.example.dev", "ok", "made"],
		]);
		expect(upsert).toHaveBeenCalledWith("status.example.dev", {
			type: "CNAME",
			name: "status.example.dev",
			content: "target.example.net",
			proxied: false,
		});
		expect(upsert).toHaveBeenCalledWith("_v.example.dev", expect.objectContaining({ proxied: true }));
	});

	it("adds each value of a name the list holds more than once, so none overwrites another (#3480)", async () => {
		const two = JSON.stringify([
			{ type: "TXT", name: "_v.example.dev", value: "one" },
			{ type: "TXT", name: "_v.example.dev", value: "two" },
		]);
		const upsert = vi.fn();
		const addRecord = vi.fn(async (_d: string, r: unknown) => r);
		const loader = {
			has: () => true,
			get: () => ({ upsertRecord: upsert, addRecord }) as unknown as Dns,
		} as unknown as PluginLoader;
		const steps = await dnsRecordsStep(loader, "/r", false, io(two));
		expect(steps.map((s) => s.status)).toEqual(["ok", "ok"]);
		expect(addRecord).toHaveBeenCalledTimes(2);
		expect(upsert).not.toHaveBeenCalled();
	});

	it("keeps a TXT value the list does not name: the zone holds old, the list has only new (#3483)", async () => {
		const z = zone([{ type: "TXT", name: "_v.example.dev", content: "old" }], { canAdd: true });
		const steps = await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		expect(steps.map((s) => s.status)).toEqual(["ok"]);
		expect(z.records.map((r) => r.content)).toEqual(["old", "new"]);
		expect(z.upsertRecord).not.toHaveBeenCalled();
	});

	it("changes nothing when it runs again", async () => {
		const z = zone([{ type: "TXT", name: "_v.example.dev", content: "old" }], { canAdd: true });
		await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		const after = JSON.stringify(z.records);
		const steps = await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		expect(steps.map((s) => s.status)).toEqual(["ok"]);
		expect(JSON.stringify(z.records)).toBe(after);
	});

	it("makes a TXT value on a name that holds none, with a provider that cannot add", async () => {
		const z = zone([], { canAdd: false });
		const steps = await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		expect(steps.map((s) => s.status)).toEqual(["ok"]);
		expect(z.records.map((r) => r.content)).toEqual(["new"]);
	});

	it("makes nothing for a TXT value the name already holds, even when another is first (no add)", async () => {
		const z = zone(
			[
				{ type: "TXT", name: "_v.example.dev", content: "old" },
				{ type: "TXT", name: "_v.example.dev", content: '"New"' },
			],
			{ canAdd: false }
		);
		const steps = await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		expect(steps.map((s) => s.status)).toEqual(["ok"]);
		expect(z.upsertRecord).not.toHaveBeenCalled();
		expect(z.records.map((r) => r.content)).toEqual(["old", '"New"']);
	});

	it("fails, and writes nothing, when the name holds another TXT value and the provider cannot add", async () => {
		const z = zone([{ type: "TXT", name: "_v.example.dev", content: "old" }], { canAdd: false });
		const steps = await dnsRecordsStep(z.loader, "/r", false, io(ONE_TXT));
		expect(steps.map((s) => s.status)).toEqual(["fail"]);
		expect(steps[0]?.message).toContain("cannot add next to it");
		expect(steps[0]?.message).toContain("add new in the zone yourself");
		expect(z.upsertRecord).not.toHaveBeenCalled();
		expect(z.records.map((r) => r.content)).toEqual(["old"]);
	});

	it("still replaces a CNAME in place", async () => {
		const list = JSON.stringify([{ type: "CNAME", name: "status.example.dev", value: "target.example.net" }]);
		const z = zone([{ type: "CNAME", name: "status.example.dev", content: "stale.example.net" }], { canAdd: true });
		await dnsRecordsStep(z.loader, "/r", false, io(list));
		expect(z.addRecord).not.toHaveBeenCalled();
		expect(z.records.map((r) => r.content)).toEqual(["target.example.net"]);
	});

	it("fails a shared name when the provider cannot add", async () => {
		const two = JSON.stringify([
			{ type: "TXT", name: "_v.example.dev", value: "one" },
			{ type: "TXT", name: "_v.example.dev", value: "two" },
		]);
		const { loader } = fakes();
		const steps = await dnsRecordsStep(loader, "/r", false, io(two));
		expect(steps.map((s) => s.status)).toEqual(["fail", "fail"]);
	});

	it("has no steps when there is no list", async () => {
		const { loader } = fakes();
		expect(await dnsRecordsStep(loader, "/r", false, io(null))).toEqual([]);
	});

	it("writes nothing on a dry run", async () => {
		const { loader, upsert } = fakes();
		const steps = await dnsRecordsStep(loader, "/r", true, io(LIST));
		expect(steps.map((s) => s.status)).toEqual(["dry-run", "dry-run"]);
		expect(upsert).not.toHaveBeenCalled();
	});

	it("fails with a todo that says what to make when there is no dns provider", async () => {
		const { loader } = fakes({ withDns: false });
		const steps = await dnsRecordsStep(loader, "/r", false, io(LIST));
		expect(steps[0]).toMatchObject({
			status: "fail",
			message: "todo: no `dns` provider is configured; make CNAME status.example.dev -> target.example.net",
		});
	});

	it("reports a record the provider refuses and goes on", async () => {
		let calls = 0;
		const { loader } = fakes({
			upsert: async (_d, r) => {
				if (calls++ === 0) throw new Error("zone not found");
				return r;
			},
		});
		const steps = await dnsRecordsStep(loader, "/r", false, io(LIST));
		expect(steps.map((s) => s.status)).toEqual(["fail", "ok"]);
		expect(steps[0]?.message).toContain("zone not found");
	});

	it("is one failing step when the list cannot be read", async () => {
		const { loader } = fakes();
		const steps = await dnsRecordsStep(loader, "/r", false, io("{"));
		expect(steps).toEqual([expect.objectContaining({ step: "read dns-records.json", status: "fail" })]);
	});
});
