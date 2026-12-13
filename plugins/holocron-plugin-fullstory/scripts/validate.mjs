#!/usr/bin/env node
/**
 * Read-only smoke test for @theholocron/holocron-plugin-fullstory.
 *
 * READ-ONLY. Tests verifyToken + analytics.whoami + analytics.describe
 * — proves the API key and capability wiring.
 *
 * Usage:
 *   pnpm --filter @theholocron/holocron-plugin-fullstory validate:plugin
 */

import chalk from "chalk";

import { AuthError, createPlugin, resolveToken, verifyToken } from "../src/index.ts";

const ok = (msg) => console.log(`${chalk.green("✓")} ${msg}`);
const fail = (msg) => console.log(`${chalk.red("✗")} ${msg}`);
const step = (msg) => console.log(chalk.cyan(`[${msg}]`));

console.log(chalk.bold("Validating @theholocron/holocron-plugin-fullstory") + chalk.dim(" (READ-ONLY)"));
console.log("");

let token;
try {
	token = resolveToken();
} catch (err) {
	if (err instanceof AuthError) {
		console.error(chalk.red(err.message));
		console.error(chalk.dim("  see: plugins/holocron-plugin-fullstory/README.md#auth"));
		process.exit(2);
	}
	throw err;
}

step("1/3 verifyToken");
const verifyResult = await verifyToken(token);
if (verifyResult.ok) ok(verifyResult.subject);
else fail(verifyResult.message);
console.log("");

const an = createPlugin({ cliToken: token }).capabilities.analytics();

step("2/3 analytics.whoami()");
await runStep(async () => ok(`org: ${(await an.whoami()).org}`));
console.log("");

step("3/3 analytics.describe()");
await runStep(async () => {
	const result = await an.describe();
	ok(`provider: ${result.provider}`);
	console.log(chalk.dim(`   envKeys: ${result.envKeys.join(", ")}`));
});

console.log("");
console.log(chalk.dim("Done. No writes."));

async function runStep(body) {
	try {
		await body();
	} catch (err) {
		fail(err instanceof Error ? err.message : String(err));
	}
}
