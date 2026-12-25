#!/usr/bin/env node
/**
 * Read-only smoke test for @theholocron/holocron-plugin-better-auth.
 *
 * READ-ONLY. Tests verifyToken + auth.describe + auth.whoami against the application named by BETTER_AUTH_URL.
 * This is the run that settles the questions the spec marks unverified: whether `x-api-key` reaches `/admin/*`.
 *
 * Usage:
 *   BETTER_AUTH_URL=https://app.example.com HOLOCRON_BETTER_AUTH_API_KEY=... \
 *     pnpm --filter @theholocron/holocron-plugin-better-auth validate:plugin
 */

import { AuthError, createPlugin, resolveBaseUrl, resolveToken, verifyToken } from "../src/index.ts";

let token;
let baseUrl;
try {
	token = resolveToken();
	baseUrl = resolveBaseUrl();
} catch (err) {
	if (err instanceof AuthError) {
		console.error(err.message);
		console.error("  see: plugins/holocron-plugin-better-auth/README.md#auth");
		process.exit(2);
	}
	throw err;
}

console.log("Validating @theholocron/holocron-plugin-better-auth (READ-ONLY)");
console.log("");

console.log("[1/3] verifyToken");
const verifyResult = await verifyToken(token, { baseUrl });
console.log(`      ${verifyResult.ok ? "✓" : "✗"} ${JSON.stringify(verifyResult)}`);
if (!verifyResult.ok) {
	const hint = hintFor(verifyResult.message);
	if (hint) console.log(`         hint: ${hint}`);
}
console.log("");

const plugin = createPlugin({ cliToken: token });
const auth = plugin.capabilities.auth();

console.log("[2/3] auth.describe()");
await runStep(async () => {
	const desc = await auth.describe();
	console.log(`      ✓ provider: ${desc.provider}`);
	console.log(`         env keys: ${desc.envKeys.join(", ")}`);
});
console.log("");

console.log("[3/3] auth.whoami()");
await runStep(async () => {
	const identity = await auth.whoami();
	console.log(`      ✓ provider: ${identity.provider}`);
	if (identity.details) {
		Object.entries(identity.details)
			.slice(0, 5)
			.forEach(([k, v]) => console.log(`         · ${k}: ${String(v)}`));
	}
});
console.log("");
console.log("Done. No writes.");

async function runStep(body) {
	try {
		await body();
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		console.log(`      ✗ ERROR: ${message}`);
		const hint = hintFor(message);
		if (hint) console.log(`         hint: ${hint}`);
	}
}

function hintFor(message) {
	if (/→ 401/.test(message))
		return "the key was not accepted — check the API-key plugin is on with enableSessionForAPIKeys: true, and that the key belongs to an admin user (not BETTER_AUTH_SECRET)";
	if (/→ 403/.test(message))
		return "the key was read but its user is not an admin — give the user the admin role or list its id in adminUserIds";
	if (/→ 404/.test(message))
		return "route not found — check the admin plugin is installed and the base path (default /api/auth) matches";
	if (/fetch failed|status: 0|network/i.test(message))
		return "network error — check the application's address is reachable";
	if (/→ 5\d\d/.test(message)) return "the application answered with a server error — check its own logs";
	return null;
}
