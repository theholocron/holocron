import { generateKeyPairSync } from "node:crypto";

import type { ProbeContext, ProbeRow } from "@theholocron/cli";
import { describe, expect, it, vi } from "vitest";

import type { AscCredentials } from "../context.js";
import { fakeMachine, type MachineOptions } from "../machine.testing.js";
import { normalizePrivateKey, teamKeyProblem } from "../private-key.js";
import { testflightPreflightProbe } from "./testflight-preflight.js";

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
	apiError?: unknown
) {
	const machine = fakeMachine({ platform: "linux", ...over });
	const rows: ProbeRow[] = [];
	const secret = vi.fn();
	const client = vi.fn(async (value: AscCredentials) => {
		if (apiError !== undefined) throw apiError;
		return machine.ctx.asc.client(value);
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
	return { rows, client, secret, calls: machine.asc.calls };
}

describe("testflightPreflightProbe", () => {
	it("only reads the exact app, internal group and build list on Linux, masking provided key values", async () => {
		const escaped = credentials.privateKey.replaceAll("\n", "\\n");
		const seen = await run({}, undefined, { ...credentials, privateKey: escaped });
		expect(seen.calls).toEqual(["apps.findByBundleId", "betaGroups.list", "builds.latestNumber"]);
		expect(seen.rows.map((row) => row.status)).toEqual(["ok", "ok", "ok", "info"]);
		expect(seen.client).toHaveBeenCalledWith(credentials);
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
		for (const groups of [[], [{ ...internal, isInternal: false }], [internal, { ...internal, id: "g2" }]]) {
			const seen = await run({ asc: { groups } });
			expect(seen.rows.at(-1)).toMatchObject({ label: "internal group", status: "fail" });
			expect(seen.calls).toEqual(["apps.findByBundleId", "betaGroups.list"]);
		}
	});

	it("refuses a malformed latest number", async () => {
		const seen = await run({ asc: { latest: "bad" } });
		expect(seen.rows.at(-1)).toMatchObject({ label: "build number", status: "fail" });
	});

	it("reports an HTTP status but never the response body or exception", async () => {
		for (const error of [{ status: 403, message: "SECRET_RESPONSE" }, new Error("SECRET_RESPONSE")]) {
			const seen = await run({}, undefined, credentials, error);
			expect(seen.rows.at(-1)).toMatchObject({ label: "App Store Connect", status: "fail" });
			expect(JSON.stringify(seen.rows)).not.toContain("SECRET_RESPONSE");
			expect(seen.rows[0]?.detail).toContain("status" in error ? "HTTP 403" : "could not be reached");
		}
	});
});
