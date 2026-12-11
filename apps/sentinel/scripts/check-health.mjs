/**
 * Run after `holocron deploy`: fails unless production serves the commit that was just deployed.
 *
 *     node scripts/check-health.mjs https://sentinel.example.dev
 */

import { BUILD_COMMIT, checkHealth } from "../dist/index.mjs";

const url = process.argv[2];
if (!url) {
	console.error("usage: node scripts/check-health.mjs <url>");
	process.exit(1);
}

const { ok, message } = await checkHealth({ url, commit: BUILD_COMMIT });
console.log(`${ok ? "✓" : "✗"} ${message}`);
process.exit(ok ? 0 : 1);
