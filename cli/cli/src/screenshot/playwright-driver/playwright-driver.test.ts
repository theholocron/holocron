import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { createPlaywrightDriver, REDACTED_SELECTOR, SETTLE_MS } from "./playwright-driver.js";
import type { PlaywrightModule } from "./playwright-driver.type.js";

function fakePlaywright(over: { waitForURL?: () => Promise<void>; settle?: () => Promise<void> } = {}) {
	const locator = { count: vi.fn(async () => 3) };
	const page = {
		goto: vi.fn(async () => undefined),
		waitForLoadState: vi.fn(async (_state: "load" | "networkidle", _options: { timeout: number }) => {
			await over.settle?.();
		}),
		url: vi.fn(() => "http://localhost:3000/"),
		waitForURL: vi.fn(async (_predicate: (url: URL) => boolean, _options: { timeout: number }) => {
			await over.waitForURL?.();
		}),
		locator: vi.fn(() => locator),
		screenshot: vi.fn(async () => new Uint8Array([9])),
	};
	const context = { newPage: vi.fn(async () => page), close: vi.fn(async () => undefined) };
	const browser = { newContext: vi.fn(async () => context), close: vi.fn(async () => undefined) };
	const mod: PlaywrightModule = { chromium: { launch: vi.fn(async () => browser) } };
	return { mod, browser, context, page, locator };
}

describe("createPlaywrightDriver", () => {
	it("opens a context at the viewport, waits for the network to settle and counts the marked elements", async () => {
		const { mod, browser, page } = fakePlaywright();
		const driver = await createPlaywrightDriver({ repoRoot: "/r", load: async () => mod });
		const session = await driver.open({ width: 390, height: 844 });
		expect(browser.newContext).toHaveBeenCalledWith({ viewport: { width: 390, height: 844 } });
		await session.goto("http://localhost:3000/x");
		expect(page.goto).toHaveBeenCalledWith("http://localhost:3000/x", { waitUntil: "domcontentloaded" });
		expect(page.waitForLoadState).toHaveBeenNthCalledWith(1, "load", { timeout: SETTLE_MS * 2 });
		expect(page.waitForLoadState).toHaveBeenNthCalledWith(2, "networkidle", { timeout: SETTLE_MS });
		expect(await session.redactedCount()).toBe(3);
		expect(page.locator).toHaveBeenCalledWith(REDACTED_SELECTOR);
	});

	it("takes the picture of a page that is slow to load and never goes network-idle, as a live page does", async () => {
		const { mod, page } = fakePlaywright({
			settle: async () => {
				throw new Error("Timeout exceeded");
			},
		});
		const session = await (
			await createPlaywrightDriver({ repoRoot: "/r", load: async () => mod })
		).open({ width: 1, height: 1 });
		await expect(session.goto("http://localhost:3000/x")).resolves.toBeUndefined();
		expect(page.waitForLoadState).toHaveBeenCalledTimes(2);
		expect(await session.screenshot()).toEqual(new Uint8Array([9]));
	});

	it("takes a png with the marked elements masked, animations off and no caret", async () => {
		const { mod, page, locator } = fakePlaywright();
		const session = await (
			await createPlaywrightDriver({ repoRoot: "/r", load: async () => mod })
		).open({
			width: 1,
			height: 1,
		});
		expect(await session.screenshot()).toEqual(new Uint8Array([9]));
		expect(page.screenshot).toHaveBeenCalledWith({
			mask: [locator],
			animations: "disabled",
			caret: "hide",
			type: "png",
		});
	});

	it("says whether the page left a path, answering false on a timeout", async () => {
		const left = fakePlaywright();
		const leftSession = await (
			await createPlaywrightDriver({ repoRoot: "/r", load: async () => left.mod })
		).open({ width: 1, height: 1 });
		expect(await leftSession.waitForPathChange("/login", 50)).toBe(true);
		const predicate = left.page.waitForURL.mock.calls[0]?.[0] as (url: URL) => boolean;
		expect(predicate(new URL("http://x/login"))).toBe(false);
		expect(predicate(new URL("http://x/favorites"))).toBe(true);

		const stuck = fakePlaywright({
			waitForURL: async () => {
				throw new Error("Timeout 50ms exceeded");
			},
		});
		const stuckSession = await (
			await createPlaywrightDriver({ repoRoot: "/r", load: async () => stuck.mod })
		).open({ width: 1, height: 1 });
		expect(await stuckSession.waitForPathChange("/login", 50)).toBe(false);
	});

	it("closes the context and the browser", async () => {
		const { mod, browser, context } = fakePlaywright();
		const driver = await createPlaywrightDriver({ repoRoot: "/r", load: async () => mod });
		await (await driver.open({ width: 1, height: 1 })).close();
		await driver.close();
		expect(context.close).toHaveBeenCalledOnce();
		expect(browser.close).toHaveBeenCalledOnce();
	});

	it("reads Playwright from a CommonJS default export", async () => {
		const { mod } = fakePlaywright();
		const driver = await createPlaywrightDriver({ repoRoot: "/r", load: async () => ({ default: mod }) });
		expect(driver).toBeDefined();
	});

	it("names the commands that add Playwright when it cannot be loaded or has no chromium", async () => {
		await expect(
			createPlaywrightDriver({
				repoRoot: "/r",
				load: async () => {
					throw new Error("Cannot find module");
				},
			})
		).rejects.toThrow(/pnpm add -D playwright.*playwright install chromium/);
		await expect(createPlaywrightDriver({ repoRoot: "/r", load: async () => ({}) })).rejects.toThrow(
			/not installed/
		);
		await expect(createPlaywrightDriver({ repoRoot: "/r", load: async () => undefined })).rejects.toThrow(
			/not installed/
		);
	});

	it("looks Playwright up from the repository root by default", async () => {
		const root = await mkdtemp(join(tmpdir(), "shot-"));
		await writeFile(join(root, "package.json"), "{}");
		await expect(createPlaywrightDriver({ repoRoot: root })).rejects.toThrow(/not installed/);

		const dir = join(root, "node_modules", "playwright");
		await mkdir(dir, { recursive: true });
		await writeFile(join(dir, "package.json"), JSON.stringify({ name: "playwright", main: "index.js" }));
		await writeFile(
			join(dir, "index.js"),
			"module.exports = { chromium: { launch: async () => ({ close: async () => {}, newContext: async () => ({}) }) } };"
		);
		const driver = await createPlaywrightDriver({ repoRoot: root });
		await driver.close();
	});
});
