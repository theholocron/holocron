import { generateKeyPairSync } from "node:crypto";

import type { ProbeContext, ProbeRow } from "@theholocron/cli";
import { describe, expect, it, vi } from "vitest";

import type { AscCredentials } from "../context.js";
import { fakeMachine, type MachineOptions } from "../machine.testing.js";
import { normalizePrivateKey, teamKeyProblem } from "../private-key.js";
import { PREFLIGHT_TIMEOUT_MS, testflightPreflightProbe } from "./testflight-preflight.js";

const key = (namedCurve: string): string =>
	generateKeyPairSync("ec", {
		namedCurve,
		privateKeyEncoding: { type: "pkcs8", format: "pem" },
		publicKeyEncoding: { type: "spki", format: "pem" },
	}).privateKey;

const credentials: AscCredentials = {
	keyId: "ABC1234567",
	issuerId: "00000000-0000-4000-8000-000000000000",
	privateKey: key("prime256v1"),
};

describe("team key format", () => {
	it("accepts a P-256 key and the recognized CI line ending variants", () => {
		for (const ending of ["\n", "\r\n", "\\n", "\\r\\n"]) {
			const privateKey = credentials.privateKey.replaceAll("\n", ending);
			expect(normalizePrivateKey(privateKey)).toBe(credentials.privateKey);
			expect(teamKeyProblem({ ...credentials, privateKey })).toBeUndefined();
		}
	});

	it("reports a field, not the input, for unsupported formats", () => {
		for (const [over, field] of [
			[{ keyId: "not-an-id" }, "KEY_ID"],
			[{ issuerId: "ABC1234567" }, "ISSUER_ID"],
			[{ privateKey: "not-a-key" }, "PRIVATE_KEY"],
			[{ privateKey: key("secp384r1") }, "PRIVATE_KEY"],
			[{ privateKey: "-----BEGIN PRIVATE KEY-----\nYWJj\n-----END PRIVATE KEY-----" }, "PRIVATE_KEY"],
		] as const) {
			const result = teamKeyProblem({ ...credentials, ...over });
			expect(result).toContain(field);
			expect(result).not.toContain(Object.values(over)[0]);
		}
	});
});

async function run(
	over: MachineOptions = {},
	args: readonly string[] | null = ["com.example.app", "ios", "Team"],
	creds: AscCredentials = credentials,
	failure?: { stage: "client" | "app" | "groups" | "builds" | "bundle" | "certificates" | "stall"; error?: unknown }
) {
	const machine = fakeMachine({ platform: "linux", ...over });
	const rows: ProbeRow[] = [];
	const secret = vi.fn();
	const requests: unknown[][] = [];
	const client = vi.fn(async (value: AscCredentials, signal?: AbortSignal) => {
		if (failure?.stage === "client") throw failure.error;
		const api = await machine.ctx.asc.client(value);
		const invoke = async <T>(
			stage: "app" | "groups" | "builds" | "bundle" | "certificates",
			args: unknown[],
			fn: () => Promise<T>
		): Promise<T> => {
			requests.push([stage, ...args]);
			if (failure?.stage === stage) throw failure.error;
			if (stage === "app" && failure?.stage === "stall")
				return new Promise<T>((_resolve, reject) =>
					signal!.addEventListener("abort", () => reject(signal!.reason), { once: true })
				);
			return fn();
		};
		return {
			...api,
			apps: {
				...api.apps,
				findByBundleId: (...args: Parameters<typeof api.apps.findByBundleId>) =>
					invoke("app", args, () => api.apps.findByBundleId(...args)),
			},
			betaGroups: {
				...api.betaGroups,
				list: (...args: Parameters<typeof api.betaGroups.list>) =>
					invoke("groups", args, () => api.betaGroups.list(...args)),
			},
			builds: {
				...api.builds,
				latestNumber: (...args: Parameters<typeof api.builds.latestNumber>) =>
					invoke("builds", args, () => api.builds.latestNumber(...args)),
			},
			provisioning: {
				hasBundleId: (...args: Parameters<typeof api.provisioning.hasBundleId>) =>
					invoke("bundle", args, () => api.provisioning.hasBundleId(...args)),
				readDistributionCertificates: () =>
					invoke("certificates", [], () => api.provisioning.readDistributionCertificates()),
			},
		};
	});
	const ctx = {
		...machine.ctx,
		asc: {
			...machine.ctx.asc,
			credentials: () =>
				over.asc?.key === false ? machine.ctx.asc.credentials() : { ok: true as const, credentials: creds },
			client,
		},
	};
	const probe = testflightPreflightProbe(ctx);
	const write = vi.fn();
	await probe.run({
		...(args === null ? {} : { args }),
		dryRun: false,
		say: (row: ProbeRow) => rows.push(row),
		write,
		cleanup: () => {},
		secret,
	} as ProbeContext);
	expect(probe.writes).toBe(false);
	expect(write).not.toHaveBeenCalled();
	expect(machine.calls.stream).toEqual([]);
	expect(machine.calls.capture).toEqual([]);
	expect(machine.written).toEqual([]);
	return { rows, client, secret, requests, calls: machine.asc.calls };
}

describe("testflightPreflightProbe", () => {
	it("only reads the exact app, internal group and build list on Linux, masking provided key values", async () => {
		const escaped = credentials.privateKey.replaceAll("\n", "\\n");
		const seen = await run(
			{
				asc: {
					app: { id: "987654", name: "Other Example", bundleId: "org.other.example" },
					groups: [
						{ id: "external", name: "Staff Release", isInternal: false },
						{ id: "internal", name: "Staff Release", isInternal: true },
						{ id: "decoy", name: "Team", isInternal: false },
					],
				},
			},
			["org.other.example", "visionos", "Staff Release"],
			{ ...credentials, privateKey: escaped }
		);
		expect(seen.calls).toEqual([
			"apps.findByBundleId",
			"betaGroups.list",
			"builds.latestNumber",
			"provisioning.hasBundleId",
			"provisioning.readDistributionCertificates",
		]);
		expect(seen.requests).toEqual([
			["app", "org.other.example"],
			["groups", "987654"],
			["builds", "987654", "VISION_OS"],
			["bundle", "org.other.example"],
			["certificates"],
		]);
		expect(seen.rows.map((row) => row.status)).toEqual(["ok", "ok", "ok", "ok", "ok", "info"]);
		expect(seen.client).toHaveBeenCalledWith(credentials, expect.any(AbortSignal));
		expect(seen.secret).toHaveBeenCalledWith(escaped);
		expect(seen.secret).toHaveBeenCalledWith(credentials.privateKey);
		expect(JSON.stringify(seen.rows)).not.toContain(credentials.privateKey);
		expect(seen.rows.at(-1)?.detail).toContain("do not prove provisioning");
	});

	it("requires all arguments and a platform that can be released", async () => {
		for (const args of [
			null,
			[],
			["com.example.app", "ios"],
			["com.example.app", "watchos", "Team"],
			["com.example.app", "ios", "Team", "extra"],
		]) {
			const seen = await run({}, args);
			expect(seen.rows[0]).toMatchObject({ label: "arguments", status: "fail" });
			expect(seen.client).not.toHaveBeenCalled();
		}
	});

	it("refuses missing and malformed credentials without contacting Apple", async () => {
		for (const seen of [
			await run({ asc: { key: false } }),
			await run({}, undefined, { ...credentials, privateKey: "not-a-key" }),
		]) {
			expect(seen.rows[0]).toMatchObject({ label: "credentials", status: "fail" });
			expect(seen.client).not.toHaveBeenCalled();
		}
	});

	it("refuses an absent app or a different bundle ID", async () => {
		for (const app of [null, { id: "200", name: "Other", bundleId: "com.example.other" }]) {
			const seen = await run({ asc: { app } });
			expect(seen.rows.at(-1)).toMatchObject({ label: "app", status: "fail" });
			expect(seen.calls).toEqual(["apps.findByBundleId"]);
		}
	});

	it("fails when the named group is external, missing or ambiguous", async () => {
		const internal = { id: "g1", name: "Team", isInternal: true };
		for (const groups of [
			[],
			[{ ...internal, isInternal: false }],
			[{ ...internal, name: "Different Team" }],
			[internal, { ...internal, id: "g2" }],
		]) {
			const seen = await run({ asc: { groups } });
			expect(seen.rows.at(-1)).toMatchObject({ label: "internal group", status: "fail" });
			expect(seen.calls).toEqual(["apps.findByBundleId", "betaGroups.list"]);
		}
	});

	it("refuses a malformed latest number", async () => {
		const seen = await run({ asc: { latest: "bad" } });
		expect(seen.rows.at(-1)).toMatchObject({ label: "build number", status: "fail" });
	});

	it("requires registered bundle ID access before checking certificate metadata", async () => {
		const seen = await run({ asc: { registeredBundleId: false } });
		expect(seen.rows.at(-1)).toMatchObject({ label: "registered bundle ID", status: "fail" });
		expect(seen.requests.at(-1)).toEqual(["bundle", "com.example.app"]);
		expect(seen.calls).not.toContain("provisioning.readDistributionCertificates");
	});

	it("reports endpoint HTTP errors after client creation without leaking the body or making later requests", async () => {
		for (const [stage, count] of [
			["app", 1],
			["groups", 2],
			["builds", 3],
			["bundle", 4],
			["certificates", 5],
		] as const) {
			const seen = await run({}, undefined, credentials, {
				stage,
				error: { status: 403, message: "SECRET_RESPONSE" },
			});
			expect(seen.client).toHaveBeenCalledOnce();
			expect(seen.requests).toHaveLength(count);
			expect(seen.requests.at(-1)?.[0]).toBe(stage);
			expect(seen.rows.at(-1)).toMatchObject({ label: "App Store Connect", status: "fail" });
			expect(seen.rows.at(-1)?.detail).toContain("HTTP 403");
			expect(JSON.stringify(seen.rows)).not.toContain("SECRET_RESPONSE");
		}
	});

	it("reports a client or network error without leaking the exception", async () => {
		const seen = await run({}, undefined, credentials, { stage: "client", error: new Error("SECRET_RESPONSE") });
		expect(seen.requests).toEqual([]);
		expect(seen.rows.at(-1)?.detail).toContain("could not be reached");
		expect(JSON.stringify(seen.rows)).not.toContain("SECRET_RESPONSE");
	});

	it("rejects an incomplete paginated group or build list", async () => {
		for (const stage of ["groups", "builds", "bundle", "certificates"] as const) {
			const error = new Error("SECRET_RESPONSE");
			error.name = "IncompleteAscListError";
			const seen = await run({}, undefined, credentials, { stage, error });
			expect(seen.rows.at(-1)).toMatchObject({ label: "App Store Connect", status: "fail" });
			expect(seen.rows.at(-1)?.detail).toContain("incomplete list");
			expect(JSON.stringify(seen.rows)).not.toContain("SECRET_RESPONSE");
		}
	});

	it("aborts a stalled request at the deadline, reports a safe failure and clears the timer", async () => {
		vi.useFakeTimers();
		try {
			const pending = run({}, undefined, credentials, { stage: "stall" });
			await vi.advanceTimersByTimeAsync(PREFLIGHT_TIMEOUT_MS);
			const seen = await pending;
			expect(seen.client.mock.calls[0]?.[1]?.aborted).toBe(true);
			expect(seen.rows.at(-1)).toMatchObject({ status: "fail", label: "App Store Connect" });
			expect(seen.rows.at(-1)?.detail).toContain("timed out");
			expect(vi.getTimerCount()).toBe(0);
			await run();
			expect(vi.getTimerCount()).toBe(0);
		} finally {
			vi.useRealTimers();
		}
	});
});
