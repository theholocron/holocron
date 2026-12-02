import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { REPO, stubFetch } from "../test-helpers.js";
import {
	clearInstallationTokenCache,
	createAppJWT,
	createInstallationClient,
	forgetInstallationToken,
	getInstallationAccessToken,
} from "./app-auth.js";

const { privateKey } = generateKeyPairSync("rsa", {
	modulusLength: 2048,
	privateKeyEncoding: { type: "pkcs1", format: "pem" },
});
const CREDS = { appId: "123456", privateKey };
const BASE = "https://gh.test";
const INSTALLATION_ID = 987;

beforeEach(() => clearInstallationTokenCache());

function decodeJwt(jwt: string) {
	const [headerB64, payloadB64, sigB64] = jwt.split(".");
	return {
		header: JSON.parse(Buffer.from(headerB64!, "base64url").toString()) as { alg: string; typ: string },
		payload: JSON.parse(Buffer.from(payloadB64!, "base64url").toString()) as {
			iat: number;
			exp: number;
			iss: string;
		},
		signingInput: `${headerB64}.${payloadB64}`,
		signature: Buffer.from(sigB64!, "base64url"),
	};
}

describe("createAppJWT", () => {
	it("produces a well-formed RS256 JWT with the App id as issuer", async () => {
		const jwt = await createAppJWT(CREDS, Date.parse("2026-01-01T00:00:00Z"));
		const { header, payload } = decodeJwt(jwt);

		expect(header).toEqual({ alg: "RS256", typ: "JWT" });
		expect(payload.iss).toBe("123456");
		expect(payload.exp - payload.iat).toBe(600);
	});

	it("backdates iat by 60s to absorb clock drift, per GitHub's own recommendation", async () => {
		const now = Date.parse("2026-01-01T00:00:00Z");
		const jwt = await createAppJWT(CREDS, now);
		const { payload } = decodeJwt(jwt);
		expect(payload.iat).toBe(Math.floor(now / 1000) - 60);
	});

	it("produces a signature that verifies against the credential's public half", async () => {
		const jwt = await createAppJWT(CREDS);
		const { signingInput, signature } = decodeJwt(jwt);
		const publicKey = createPublicKey(privateKey);
		const isValid = verify("sha256", Buffer.from(signingInput), publicKey, signature);
		expect(isValid).toBe(true);
	});
});

describe("getInstallationAccessToken", () => {
	it("POSTs to /app/installations/{id}/access_tokens with a Bearer App JWT", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { token: "ghs_installation_token", expires_at: "2026-01-01T01:00:00Z" } },
		]);

		const result = await getInstallationAccessToken(CREDS, INSTALLATION_ID, { baseUrl: BASE, fetch });

		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe(`${BASE}/app/installations/${INSTALLATION_ID}/access_tokens`);
		const authHeader = calls[0]?.headers.authorization;
		expect(authHeader).toMatch(/^Bearer /);
		const { payload } = decodeJwt(authHeader!.slice("Bearer ".length));
		expect(payload.iss).toBe("123456");
		expect(result).toEqual({ token: "ghs_installation_token", expiresAt: "2026-01-01T01:00:00Z" });
	});

	it("throws ProviderApiError on a non-ok response", async () => {
		const { fetch } = stubFetch([{ status: 404, text: "Not Found" }]);
		const err = await getInstallationAccessToken(CREDS, INSTALLATION_ID, { baseUrl: BASE, fetch }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(Error);
		expect((err as Error).message).toMatch(/access_tokens.*404/);
	});

	it("falls back to an empty body when a non-ok response's own .text() rejects", async () => {
		const brokenFetch = vi.fn().mockResolvedValue({
			ok: false,
			status: 500,
			text: () => Promise.reject(new Error("stream already consumed")),
		});
		const err = await getInstallationAccessToken(CREDS, INSTALLATION_ID, {
			baseUrl: BASE,
			fetch: brokenFetch as unknown as typeof fetch,
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(Error);
		expect((err as Error).message).toMatch(/access_tokens.*500/);
	});

	it("defaults to https://api.github.com and globalThis.fetch when no overrides are given", async () => {
		const mockFetch = vi
			.fn()
			.mockResolvedValue(
				new Response(JSON.stringify({ token: "ghs_x", expires_at: "2026-01-01T01:00:00Z" }), { status: 201 })
			);
		vi.stubGlobal("fetch", mockFetch);
		try {
			await getInstallationAccessToken(CREDS, INSTALLATION_ID);
			expect(mockFetch).toHaveBeenCalledWith(
				`https://api.github.com/app/installations/${INSTALLATION_ID}/access_tokens`,
				expect.anything()
			);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});

describe("createInstallationClient", () => {
	it("exchanges for an installation token, then returns a GitHubClient authenticated with it", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { token: "ghs_installation_token", expires_at: "2026-01-01T01:00:00Z" } },
			{ status: 200, body: { name: "test-repo", full_name: REPO } },
		]);

		const client = await createInstallationClient(CREDS, INSTALLATION_ID, { baseUrl: BASE, fetch });
		await client.repos.getRepo(REPO);

		expect(calls[0]?.url).toBe(`${BASE}/app/installations/${INSTALLATION_ID}/access_tokens`);
		expect(calls[1]?.headers.authorization).toBe("Bearer ghs_installation_token");
	});
});

describe("installation token cache", () => {
	const T0 = Date.parse("2026-01-01T00:00:00Z");
	const mint = (token: string, expires = "2026-01-01T01:00:00Z") => ({
		status: 201,
		body: { token, expires_at: expires },
	});

	it("reuses a token until five minutes before it expires", async () => {
		const { fetch, calls } = stubFetch([mint("a"), mint("b")]);
		const get = (now: number) =>
			getInstallationAccessToken(CREDS, INSTALLATION_ID, { baseUrl: BASE, fetch, now: () => now });

		expect((await get(T0)).token).toBe("a");
		expect((await get(T0 + 54 * 60_000)).token).toBe("a");
		expect(calls).toHaveLength(1);
		expect((await get(T0 + 56 * 60_000)).token).toBe("b");
		expect(calls).toHaveLength(2);
	});

	it("mints once for concurrent callers", async () => {
		const { fetch, calls } = stubFetch([mint("a")]);
		const opts = { baseUrl: BASE, fetch, now: () => T0 };
		const all = await Promise.all([
			getInstallationAccessToken(CREDS, INSTALLATION_ID, opts),
			getInstallationAccessToken(CREDS, INSTALLATION_ID, opts),
			getInstallationAccessToken(CREDS, INSTALLATION_ID, opts),
		]);
		expect(all.map((t) => t.token)).toEqual(["a", "a", "a"]);
		expect(calls).toHaveLength(1);
	});

	it("does not share a token across installations, apps or hosts", async () => {
		const { fetch, calls } = stubFetch([mint("a"), mint("b"), mint("c"), mint("d")]);
		const opts = { baseUrl: BASE, fetch, now: () => T0 };
		await getInstallationAccessToken(CREDS, 1, opts);
		await getInstallationAccessToken(CREDS, 2, opts);
		await getInstallationAccessToken({ ...CREDS, appId: "other" }, 1, opts);
		await getInstallationAccessToken(CREDS, 1, { ...opts, baseUrl: "https://other.test" });
		expect(calls).toHaveLength(4);
	});

	it("never caches a failure", async () => {
		const { fetch, calls } = stubFetch([{ status: 500, text: "boom" }, mint("a")]);
		const opts = { baseUrl: BASE, fetch, now: () => T0 };
		await expect(getInstallationAccessToken(CREDS, INSTALLATION_ID, opts)).rejects.toThrow(/500/);
		expect((await getInstallationAccessToken(CREDS, INSTALLATION_ID, opts)).token).toBe("a");
		expect(calls).toHaveLength(2);
	});

	it("does not cache a token whose mint was forgotten while it was in flight, and does not drop the newer mint's", async () => {
		const { fetch, calls } = stubFetch([mint("one"), mint("two")]);
		const opts = { baseUrl: BASE, fetch, now: () => T0 };
		const first = getInstallationAccessToken(CREDS, INSTALLATION_ID, opts);
		// Forgotten before the first mint settles, e.g. after a 401 on a token that was already being replaced.
		forgetInstallationToken(CREDS, INSTALLATION_ID, opts);
		const second = getInstallationAccessToken(CREDS, INSTALLATION_ID, opts);
		const [a, b] = [await first, await second];
		// Which request reaches `fetch` first depends on how long each JWT takes to sign, so the replies are not
		// matched to the calls: each mint gets one of the two, and both are made.
		expect(new Set([a.token, b.token])).toEqual(new Set(["one", "two"]));
		// Only the newer mint was kept: a third call neither mints nor returns the forgotten one's token.
		expect((await getInstallationAccessToken(CREDS, INSTALLATION_ID, opts)).token).toBe(b.token);
		expect(calls).toHaveLength(2);
	});

	it("forgetInstallationToken drops one cached token", async () => {
		const { fetch, calls } = stubFetch([mint("a"), mint("b")]);
		const opts = { baseUrl: BASE, fetch, now: () => T0 };
		await getInstallationAccessToken(CREDS, INSTALLATION_ID, opts);
		forgetInstallationToken(CREDS, INSTALLATION_ID, opts);
		expect((await getInstallationAccessToken(CREDS, INSTALLATION_ID, opts)).token).toBe("b");
		expect(calls).toHaveLength(2);
	});
});
