import { describe, expect, it, vi } from "vitest";

import type { PluginToken, VerifyTokenResult } from "../auth/index.js";
import { whoamiAction } from "./whoami-action.js";
import type { WhoamiInput } from "./whoami-action.type.js";

const now = () => new Date("2026-11-28T12:00:00Z");
const accepted: VerifyTokenResult = { ok: true, subject: "user @ me@example.com" };
const declared: PluginToken[] = [
	{
		envName: "HOLOCRON_X_TOKEN",
		keyringKey: "x",
		expect: {
			rotation: { maxAgeDays: 30, warnDays: 5 },
			permissions: { ci: { pages: "required", dns: "absent" }, dev: { pages: "required" } },
		},
	},
];

const build = (over: Partial<WhoamiInput> = {}) =>
	whoamiAction({
		provider: "x",
		token: () => "secret-value",
		verify: async () => accepted,
		tokens: declared,
		now,
		...over,
	})({ dryRun: false });

const byId = (rows: Awaited<ReturnType<typeof build>>, suffix: string) =>
	rows.find((row) => row.id === `x:whoami:${suffix}`);

describe("whoamiAction", () => {
	it("fails with the resolver's message when there is no token", async () => {
		const rows = await build({
			token: () => {
				throw new Error("no X token found");
			},
		});
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "x:whoami:token", status: "fail" });
		expect(rows[0]?.detail).toContain("no X token found");
	});

	it("reports the identity, then rotation and the declared permissions", async () => {
		const rows = await build({
			lifetime: async () => ({ createdAt: "2026-11-20T00:00:00Z", expiresAt: "2027-03-01" }),
		});
		expect(byId(rows, "identity")).toMatchObject({ status: "ok", detail: "user @ me@example.com" });
		expect(byId(rows, "expiry")?.status).toBe("ok");
		expect(byId(rows, "age")?.status).toBe("ok");
		const permissions = byId(rows, "permissions");
		expect(permissions?.status).toBe("skip");
		expect(permissions?.detail).toContain("ci needs pages; must not have dns");
		expect(permissions?.detail).toContain("dev needs pages");
		expect(permissions?.detail).toContain("holocron probe x token --environment <layer>");
	});

	it("never carries the token value", async () => {
		const rows = await build({ lifetime: async () => ({ expiresAt: "2027-03-01" }) });
		expect(JSON.stringify(rows)).not.toContain("secret-value");
	});

	it("fails with the vendor's reason when the token is refused, and stops there", async () => {
		const rows = await build({ verify: async () => ({ ok: false, message: "401 invalid token" }) });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "x:whoami:identity", status: "fail", problems: ["401 invalid token"] });
	});

	it("turns a throw from verify into the failing identity row", async () => {
		const rows = await build({
			verify: async () => {
				throw new Error("network down");
			},
		});
		expect(rows[0]?.status).toBe("fail");
		expect(rows[0]?.problems[0]).toContain("network down");
	});

	it("uses the expiry the verify result carries when there is no lifetime reader", async () => {
		const rows = await build({ verify: async () => ({ ...accepted, expiresAt: "2026-12-01" }) });
		expect(byId(rows, "expiry")).toMatchObject({ status: "fail" });
	});

	it("keeps the verify expiry when the lifetime reader says nothing", async () => {
		const rows = await build({
			verify: async () => ({ ...accepted, expiresAt: "2027-06-01" }),
			lifetime: async () => undefined,
		});
		expect(byId(rows, "expiry")?.status).toBe("ok");
	});

	it("judges age by the declared rotation policy and fails a token that is too old", async () => {
		const rows = await build({ lifetime: async () => ({ createdAt: "2026-09-01T00:00:00Z" }) });
		expect(byId(rows, "age")).toMatchObject({ status: "fail" });
		expect(byId(rows, "age")?.problems).toHaveLength(1);
		expect(byId(rows, "age")?.detail).toContain("over the 30 days allowed");
	});

	it("says the provider exposes nothing when no lifetime is known", async () => {
		const rows = await build();
		expect(byId(rows, "rotation")).toMatchObject({ status: "skip" });
		expect(byId(rows, "rotation")?.detail).toContain("does not expose");
	});

	it("skips, never fails, when the lifetime cannot be read", async () => {
		const rows = await build({
			lifetime: async () => {
				throw new Error("403 forbidden");
			},
		});
		expect(byId(rows, "rotation")).toMatchObject({ status: "skip" });
		expect(byId(rows, "rotation")?.detail).toContain("403 forbidden");
		expect(rows.some((row) => row.status === "fail")).toBe(false);
	});

	it("falls back to the default rotation policy for a token that declares none", async () => {
		const rows = await build({
			tokens: [{ envName: "HOLOCRON_X_TOKEN", keyringKey: "x" }],
			lifetime: async () => ({ createdAt: "2026-09-01T00:00:00Z" }),
		});
		expect(byId(rows, "age")?.detail).toContain("rotate after 90");
		expect(byId(rows, "permissions")?.detail).toContain("declares none");
	});

	it("describes a layer that only holds the token, and names the probe given", async () => {
		const rows = await build({
			tokens: [{ envName: "HOLOCRON_X_TOKEN", keyringKey: "x", expect: { layers: ["ci"] } }],
			proveWith: "holocron probe x repo",
		});
		const detail = byId(rows, "permissions")?.detail;
		expect(detail).toContain("ci holds it, no permission rules");
		expect(detail).toContain("`holocron probe x repo`");
	});

	it("describes a layer that only forbids permissions", async () => {
		const rows = await build({
			tokens: [
				{ envName: "HOLOCRON_X_TOKEN", keyringKey: "x", expect: { permissions: { ci: { dns: "absent" } } } },
			],
		});
		expect(byId(rows, "permissions")?.detail).toContain("ci must not have dns");
	});

	it("reads the clock when none is injected", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
		try {
			const rows = await whoamiAction({
				provider: "x",
				token: () => "t",
				verify: async () => accepted,
				tokens: declared,
				lifetime: async () => ({ expiresAt: "2027-03-01" }),
			})({ dryRun: false });
			expect(byId(rows, "expiry")?.detail).toContain("days left");
		} finally {
			vi.useRealTimers();
		}
	});
});
