/**
 * App Store Connect authentication: every request carries a JWT signed with ES256 and the team's private key.
 *
 * The token has the header `alg`, `kid` and `typ`, and the payload `iss` (the issuer id), `iat`, `exp` and `aud`
 * (`appstoreconnect-v1`). Apple rejects a token that lasts more than 20 minutes, so this signs one for 15, reuses it until
 * 2 minutes before it ends and then signs another. Web Crypto gives an ES256 signature in the form a JWT needs (the raw
 * `r` and `s`, 64 bytes), so it is not converted, and nothing here needs `node:crypto` or a JWT library.
 *
 * Only a team key is supported: an individual key has a different payload (`sub: "user"`, no `iss`), cannot use the
 * provisioning endpoints, and Xcode's upload is reported to refuse it.
 *
 * https://developer.apple.com/documentation/appstoreconnectapi/generating-tokens-for-api-requests
 */

/* eslint-disable n/no-unsupported-features/node-builtins -- Web Crypto (crypto.subtle) is deliberate here: it is what
 * lets the signing run unchanged in Node and on an edge runtime, with no JWT library. eslint-plugin-n's node-builtins
 * table still flags the global as experimental on this repo's engines floor although it is stable and verified. */

/** The audience Apple expects. */
const AUDIENCE = "appstoreconnect-v1";
/** Apple rejects a token that lasts longer than this. */
const MAX_LIFETIME_SECONDS = 20 * 60;

/** What identifies the team's key. */
export interface TokenSignerOptions {
	/** The key's id (`kid`), the ten characters shown next to the key in App Store Connect. */
	keyId: string;
	/** The issuer id of the team (`iss`), a UUID shown above the list of keys. */
	issuerId: string;
	/** The key's `.p8` file as text: PEM, PKCS#8. `\n` written as two characters, as an environment variable often holds it, is accepted. */
	privateKey: string;
	/** The clock, in milliseconds since the epoch. Injectable for tests. Defaults to `Date.now`. */
	now?: () => number;
	/** How long each token lasts, in seconds. Defaults to 900 (15 minutes); more than 1200 is refused. */
	lifetimeSeconds?: number;
	/** A token is replaced this many seconds before it ends. Defaults to 120. */
	renewBeforeSeconds?: number;
}

/** Hands out a valid token, signing a new one only when the last is about to end. */
export interface TokenSigner {
	/** The current token. Calls made while one is being signed share it. */
	token(): Promise<string>;
}

/** Base64url without padding, as a JWT writes it. */
export function base64UrlEncode(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** The DER bytes of a PEM PKCS#8 private key. */
function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
	const body = pem
		.replaceAll("\\n", "\n")
		.replace(/-----BEGIN [A-Z ]+-----/, "")
		.replace(/-----END [A-Z ]+-----/, "")
		.replaceAll(/\s+/g, "");
	const binary = atob(body);
	const der = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) der[i] = binary.charCodeAt(i);
	return der;
}

/**
 * Makes a signer for a team key. The key is imported on first use, not here, so a signer can be made with no key at
 * hand; a key that is not a PKCS#8 P-256 key fails then, at the first `token()`.
 *
 * @param opts - The team's key and how long its tokens last.
 * @throws {RangeError} When `lifetimeSeconds` is not between 1 and 1200: Apple would refuse the token.
 */
export function createTokenSigner(opts: TokenSignerOptions): TokenSigner {
	const lifetime = opts.lifetimeSeconds ?? 15 * 60;
	if (!(lifetime > 0 && lifetime <= MAX_LIFETIME_SECONDS)) {
		throw new RangeError(
			`lifetimeSeconds must be between 1 and ${MAX_LIFETIME_SECONDS}; Apple rejects a longer token`
		);
	}
	const renewBefore = opts.renewBeforeSeconds ?? 120;
	const now = opts.now ?? Date.now;
	let key: Promise<CryptoKey> | undefined;
	let current: { value: string; renewAt: number } | undefined;
	let signing: Promise<string> | undefined;

	const sign = async (): Promise<string> => {
		key ??= crypto.subtle.importKey(
			"pkcs8",
			pemToDer(opts.privateKey),
			{ name: "ECDSA", namedCurve: "P-256" },
			false,
			["sign"]
		);
		const iat = Math.floor(now() / 1000);
		const exp = iat + lifetime;
		const encoder = new TextEncoder();
		const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: "ES256", kid: opts.keyId, typ: "JWT" })));
		const payload = base64UrlEncode(
			encoder.encode(JSON.stringify({ iss: opts.issuerId, iat, exp, aud: AUDIENCE }))
		);
		const input = `${header}.${payload}`;
		const signature = await crypto.subtle.sign(
			{ name: "ECDSA", hash: "SHA-256" },
			await key,
			encoder.encode(input)
		);
		current = {
			value: `${input}.${base64UrlEncode(new Uint8Array(signature))}`,
			renewAt: (exp - renewBefore) * 1000,
		};
		return current.value;
	};

	return {
		async token() {
			if (current && now() < current.renewAt) return current.value;
			signing ??= sign().finally(() => {
				signing = undefined;
			});
			return signing;
		},
	};
}
