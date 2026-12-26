import { describe, expect, it } from "vitest";

import { decodeJwt, ISSUER_ID, KEY_ID, PRIVATE_KEY, signatureIsValid, T0 } from "../test-helpers.js";
import { base64UrlEncode, createTokenSigner } from "./token-signer.js";

const signer = (over: Partial<Parameters<typeof createTokenSigner>[0]> = {}) =>
	createTokenSigner({ keyId: KEY_ID, issuerId: ISSUER_ID, privateKey: PRIVATE_KEY, now: () => T0, ...over });

describe("createTokenSigner", () => {
	it("signs an ES256 JWT with the key id, the issuer id and Apple's audience", async () => {
		const { header, payload } = decodeJwt(await signer().token());
		expect(header).toEqual({ alg: "ES256", kid: KEY_ID, typ: "JWT" });
		expect(payload).toEqual({ iss: ISSUER_ID, iat: T0 / 1000, exp: T0 / 1000 + 900, aud: "appstoreconnect-v1" });
	});

	it("signs with the raw r and s Apple expects, which the public key verifies, and rejects another key's", async () => {
		const jwt = await signer().token();
		expect(decodeJwt(jwt).signature).toHaveLength(64);
		expect(signatureIsValid(jwt)).toBe(true);
		const [header, payload, signature] = jwt.split(".");
		const tampered = `${header}.${payload!.startsWith("e") ? "f" : "e"}${payload!.slice(1)}.${signature}`;
		expect(signatureIsValid(tampered)).toBe(false);
	});

	it("lasts 15 minutes unless told otherwise, and never more than Apple's 20", async () => {
		const short = decodeJwt(await signer({ lifetimeSeconds: 60 }).token()).payload;
		expect((short["exp"] as number) - (short["iat"] as number)).toBe(60);
		const longest = decodeJwt(await signer({ lifetimeSeconds: 1200 }).token()).payload;
		expect((longest["exp"] as number) - (longest["iat"] as number)).toBe(1200);
		expect(() => signer({ lifetimeSeconds: 1201 })).toThrow(RangeError);
		expect(() => signer({ lifetimeSeconds: 0 })).toThrow(/between 1 and 1200/);
	});

	it("reuses a token until 2 minutes before it ends, then signs another", async () => {
		let now = T0;
		const s = signer({ now: () => now });
		const first = await s.token();
		now = T0 + 12 * 60 * 1000;
		expect(await s.token()).toBe(first);
		now = T0 + (15 * 60 - 120) * 1000;
		const second = await s.token();
		expect(second).not.toBe(first);
		expect(decodeJwt(second).payload["iat"]).toBe(now / 1000);
	});

	it("renews a given number of seconds before the end", async () => {
		let now = T0;
		const s = signer({ now: () => now, renewBeforeSeconds: 600 });
		const first = await s.token();
		now = T0 + 299 * 1000;
		expect(await s.token()).toBe(first);
		now = T0 + 300 * 1000;
		expect(await s.token()).not.toBe(first);
	});

	it("signs once when several calls ask at the same moment", async () => {
		const s = signer();
		const tokens = await Promise.all([s.token(), s.token(), s.token()]);
		expect(new Set(tokens).size).toBe(1);
	});

	it("accepts a key whose newlines were written as the two characters backslash and n", async () => {
		const escaped = PRIVATE_KEY.trim().replaceAll("\n", "\\n");
		expect(signatureIsValid(await signer({ privateKey: escaped }).token())).toBe(true);
	});

	it("makes a signer with no usable key, and fails only at the first token", async () => {
		const s = signer({ privateKey: "not a key" });
		await expect(s.token()).rejects.toThrow();
	});
});

describe("base64UrlEncode", () => {
	it("uses the URL alphabet and no padding", () => {
		expect(base64UrlEncode(new Uint8Array([251, 255, 254]))).toBe("-__-");
		expect(base64UrlEncode(new Uint8Array([102]))).toBe("Zg");
	});
});
