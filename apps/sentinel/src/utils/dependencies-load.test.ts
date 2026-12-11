import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const { dependencies } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
	dependencies: Record<string, string>;
};

/**
 * The deployed function's module loader cannot `require()` an ES module, though local Node can. A CommonJS dependency
 * that starts requiring one passes every other test and then crashes each webhook in production (`ERR_REQUIRE_ESM`):
 * `editorconfig` 4.0.3 did, through `verkit`. Each third-party dependency is loaded with that ability switched off.
 */
describe("Sentinel's dependencies load without require(esm)", () => {
	it.each(Object.keys(dependencies).filter((name) => !name.startsWith("@theholocron/")))("%s", (name) => {
		expect(() =>
			execFileSync(
				process.execPath,
				["--no-experimental-require-module", "--input-type=module", "-e", `await import("${name}")`],
				{ cwd: root, stdio: "pipe" }
			)
		).not.toThrow();
	});
});
