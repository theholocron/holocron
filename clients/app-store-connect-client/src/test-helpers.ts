import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";

import { stubFetch } from "@theholocron/http-client/testing";

import { createAppStoreConnectClient } from "./index.js";

export { stubFetch };

/** A throwaway P-256 key, as App Store Connect gives one: a `.p8` file, PEM, PKCS#8. */
const pair = generateKeyPairSync("ec", {
	namedCurve: "P-256",
	privateKeyEncoding: { type: "pkcs8", format: "pem" },
	publicKeyEncoding: { type: "spki", format: "pem" },
});

/** The key's PEM text. */
export const PRIVATE_KEY = pair.privateKey;
/** The matching public key, to check a signature with. */
export const PUBLIC_KEY = pair.publicKey;

/** Invented identifiers: nothing here is a real team's. */
export const KEY_ID = "ABC1234567";
export const ISSUER_ID = "00000000-0000-4000-8000-000000000000";

/** One fixed moment, in milliseconds, so a token's times are known. */
export const T0 = Date.parse("2026-01-01T00:00:00Z");

/** The parts of a JWT, decoded. */
export function decodeJwt(jwt: string) {
	const [header, payload, signature] = jwt.split(".");
	return {
		header: JSON.parse(Buffer.from(header!, "base64url").toString()) as Record<string, unknown>,
		payload: JSON.parse(Buffer.from(payload!, "base64url").toString()) as Record<string, unknown>,
		signingInput: `${header}.${payload}`,
		signature: Buffer.from(signature!, "base64url"),
	};
}

/** Whether a JWT's signature is a valid ES256 one under the public key (the raw `r` and `s`, as a JWT writes it). */
export function signatureIsValid(jwt: string, publicKey: string = PUBLIC_KEY): boolean {
	// Not through decodeJwt: a tampered token is checked as bytes, whether or not its payload is still JSON.
	const [header, payload, signature] = jwt.split(".");
	const signingInput = `${header}.${payload}`;
	return verify(
		"sha256",
		Buffer.from(signingInput),
		{ key: createPublicKey(publicKey), dsaEncoding: "ieee-p1363" },
		Buffer.from(signature ?? "", "base64url")
	);
}

/** A client over a stubbed `fetch`, with the clock fixed unless a test moves it. */
export function clientWith(responses: Parameters<typeof stubFetch>[0], over: { now?: () => number } = {}) {
	const { fetch, calls } = stubFetch(responses);
	const client = createAppStoreConnectClient({
		keyId: KEY_ID,
		issuerId: ISSUER_ID,
		privateKey: PRIVATE_KEY,
		fetch,
		now: over.now ?? (() => T0),
	});
	return { client, calls };
}
