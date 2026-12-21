import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { ScreenshotDriver, ScreenshotSession } from "../capture-screenshots/index.js";
import type { PlaywrightDriverOptions, PlaywrightModule } from "./playwright-driver.type.js";

/** The selector of an element whose text is personal data: the picture covers it (spec `tool-screenshot-command`). */
export const REDACTED_SELECTOR = '[data-redacted="true"]';

/** Playwright from the repository's own `node_modules`, so the CLI carries no copy and a repo pins its own version. */
async function loadRepositoryPlaywright(repoRoot: string): Promise<unknown> {
	const resolved = createRequire(join(repoRoot, "package.json")).resolve("playwright");
	return import(pathToFileURL(resolved).href) as Promise<unknown>;
}

const isPlaywright = (mod: unknown): mod is PlaywrightModule =>
	typeof mod === "object" && mod !== null && "chromium" in mod;

/**
 * A browser driver over Playwright's Chromium. Playwright is loaded when the driver is made, from the repository that
 * runs the command, and a repository without it gets the two commands that add it and a browser.
 *
 * @throws {Error} When `playwright` cannot be loaded from the repository.
 */
export async function createPlaywrightDriver(options: PlaywrightDriverOptions): Promise<ScreenshotDriver> {
	const load = options.load ?? loadRepositoryPlaywright;
	let mod: unknown;
	try {
		mod = await load(options.repoRoot);
	} catch {
		mod = undefined;
	}
	// Playwright is CommonJS: under `import()` its exports may sit on `default`.
	const playwright = isPlaywright(mod) ? mod : (mod as { default?: unknown } | undefined)?.default;
	if (!isPlaywright(playwright)) {
		throw new Error(
			"Playwright is not installed in this repository: run `pnpm add -D playwright` and `pnpm exec playwright install chromium`"
		);
	}
	const browser = await playwright.chromium.launch();
	return {
		async open(viewport): Promise<ScreenshotSession> {
			const context = await browser.newContext({ viewport });
			const page = await context.newPage();
			return {
				async goto(url) {
					await page.goto(url, { waitUntil: "networkidle" });
				},
				async waitForPathChange(from, timeoutMs) {
					try {
						await page.waitForURL((url) => url.pathname !== from, { timeout: timeoutMs });
						return true;
					} catch {
						return false;
					}
				},
				redactedCount: () => page.locator(REDACTED_SELECTOR).count(),
				screenshot: () =>
					page.screenshot({
						mask: [page.locator(REDACTED_SELECTOR)],
						animations: "disabled",
						caret: "hide",
						type: "png",
					}),
				close: () => context.close(),
			};
		},
		close: () => browser.close(),
	};
}
