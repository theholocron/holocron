/**
 * GitHub App authentication — a signed App JWT, exchanged for a
 * short-lived installation access token, exchanged for a ready-to-use
 * `GitHubClient`. Web Crypto only (see `pem.ts`), so this runs unchanged
 * on Cloudflare Workers and in Node — no vendor-specific JWT library, no
 * `nodejs_compat` flag.
 *
 * https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app
 * https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation
 */

/* eslint-disable n/no-unsupported-features/node-builtins -- Web Crypto (crypto.subtle) is
 * deliberate here, not an oversight — it's what lets GitHub App JWT signing run unchanged
 * on Cloudflare Workers (no node:crypto, no nodejs_compat flag) and in Node.
 * eslint-plugin-n's node-builtins compat table still flags the global as experimental on
 * this repo's engines floor even though it's been stable and verified working.
 * Source-level, not config-level, because astromech's --config resolver currently
 * overrides this package's local eslint.config.ts entirely (theholocron/holocron#749) —
 * drop this once that's fixed and the local exception is honored again. */

import { ProviderApiError } from "@theholocron/http-client";

import { createGitHubClient, type GitHubClient } from "../index.js";
import type { GitHubClientOptions } from "../utils.js";
import { base64UrlEncode, importRsaPrivateKey } from "./pem.js";

/** The credentials identifying a GitHub App: its id and private key. */
export interface GitHubAppCredentials {
	/** The App's numeric id (not the client id). */
	appId: string;
	/** PEM-encoded RSA private key — PKCS#1 (GitHub's default download format) or PKCS#8, either works. */
	privateKey: string;
}

/** A short-lived installation access token and when it expires. */
export interface InstallationAccessToken {
	/** The installation access token, used as a bearer token for the REST API. */
	token: string;
	/** ISO 8601 — installation tokens are short-lived, about an hour. */
	expiresAt: string;
}

const CLOCK_DRIFT_BUFFER_SECONDS = 60;
/** GitHub rejects an App JWT with more than 10 minutes between iat and exp. */
const JWT_LIFETIME_SECONDS = 600;

/**
 * Signs a JWT identifying this App (not a specific installation) — the
 * credential used only to request an installation access token, never
 * to call the REST API directly.
 */
export async function createAppJWT(creds: GitHubAppCredentials, now: number = Date.now()): Promise<string> {
	const key = await importRsaPrivateKey(creds.privateKey);
	const iat = Math.floor(now / 1000) - CLOCK_DRIFT_BUFFER_SECONDS;
	const exp = iat + JWT_LIFETIME_SECONDS;

	const header = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
	const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ iat, exp, iss: creds.appId })));
	const signingInput = `${header}.${payload}`;

	const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signingInput));
	return `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/** Options for minting and caching an installation token. */
export type InstallationTokenOptions = Pick<GitHubClientOptions, "baseUrl" | "fetch"> & {
	/** Clock in ms since the epoch; injectable for tests. */
	now?: () => number;
};

/** A cached token is dropped this long before GitHub says it expires. */
const REFRESH_BEFORE_EXPIRY_MS = 5 * 60 * 1000;

const tokenCache = new Map<string, InstallationAccessToken>();
const inFlight = new Map<string, Promise<InstallationAccessToken>>();

/** Key by app, API host and installation only — never the private key. */
function cacheKey(creds: GitHubAppCredentials, installationId: number, opts: InstallationTokenOptions): string {
	return `${creds.appId}|${opts.baseUrl ?? "https://api.github.com"}|${installationId}`;
}

/** Drops every cached installation token (tests, or a rotated App key). */
export function clearInstallationTokenCache(): void {
	tokenCache.clear();
	inFlight.clear();
}

/** Drops one cached token — call it when GitHub answers 401 for a token that was still cached. */
export function forgetInstallationToken(
	creds: GitHubAppCredentials,
	installationId: number,
	opts: InstallationTokenOptions = {}
): void {
	const key = cacheKey(creds, installationId, opts);
	tokenCache.delete(key);
	inFlight.delete(key);
}

async function mintInstallationAccessToken(
	creds: GitHubAppCredentials,
	installationId: number,
	opts: InstallationTokenOptions
): Promise<InstallationAccessToken> {
	const jwt = await createAppJWT(creds, opts.now?.());
	const baseUrl = opts.baseUrl ?? "https://api.github.com";
	const fetchImpl = opts.fetch ?? globalThis.fetch;

	const res = await fetchImpl(`${baseUrl}/app/installations/${installationId}/access_tokens`, {
		method: "POST",
		headers: {
			authorization: `Bearer ${jwt}`,
			accept: "application/vnd.github+json",
			"x-github-api-version": "2022-11-28",
		},
	});
	if (!res.ok) {
		const body = await res.text().catch(() => "");
		throw new ProviderApiError(
			`GitHub POST /app/installations/${installationId}/access_tokens → ${res.status}`,
			res.status,
			body
		);
	}
	const json = (await res.json()) as { token: string; expires_at: string };
	return { token: json.token, expiresAt: json.expires_at };
}

/**
 * Exchanges an App JWT for an installation access token — the credential
 * that actually authenticates REST calls, scoped to exactly one
 * installation (D10: never a hardcoded org — the caller supplies which
 * installation, from the webhook payload that triggered this).
 *
 * The token is cached in memory (per app, API host and installation) until
 * five minutes before it expires; concurrent callers share one mint and a
 * failure is never cached.
 */
export async function getInstallationAccessToken(
	creds: GitHubAppCredentials,
	installationId: number,
	opts: InstallationTokenOptions = {}
): Promise<InstallationAccessToken> {
	const key = cacheKey(creds, installationId, opts);
	const now = opts.now?.() ?? Date.now();

	const cached = tokenCache.get(key);
	if (cached && Date.parse(cached.expiresAt) - REFRESH_BEFORE_EXPIRY_MS > now) return cached;

	const pending = inFlight.get(key);
	if (pending) return pending;

	const mint = mintInstallationAccessToken(creds, installationId, opts)
		.then((token) => {
			if (inFlight.get(key) === mint) tokenCache.set(key, token);
			return token;
		})
		.finally(() => {
			if (inFlight.get(key) === mint) inFlight.delete(key);
		});
	inFlight.set(key, mint);
	return mint;
}

/** The whole flow in one call — an already-authenticated `GitHubClient` scoped to one installation. */
export async function createInstallationClient(
	creds: GitHubAppCredentials,
	installationId: number,
	opts: InstallationTokenOptions = {}
): Promise<GitHubClient> {
	const { token } = await getInstallationAccessToken(creds, installationId, opts);
	return createGitHubClient({
		token,
		baseUrl: opts.baseUrl,
		fetch: opts.fetch,
	});
}
