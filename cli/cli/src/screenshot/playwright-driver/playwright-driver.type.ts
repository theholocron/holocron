/** The part of a Playwright locator the driver uses. */
export interface PlaywrightLocator {
	count(): Promise<number>;
}

/** The part of a Playwright page the driver uses. */
export interface PlaywrightPage {
	goto(url: string, options: { waitUntil: "domcontentloaded" }): Promise<unknown>;
	waitForLoadState(state: "load" | "networkidle", options: { timeout: number }): Promise<void>;
	url(): string;
	waitForURL(predicate: (url: URL) => boolean, options: { timeout: number }): Promise<void>;
	locator(selector: string): PlaywrightLocator;
	screenshot(options: {
		mask: PlaywrightLocator[];
		animations: "disabled";
		caret: "hide";
		type: "png";
	}): Promise<Uint8Array>;
}

/** The part of a Playwright browser context the driver uses. */
export interface PlaywrightContext {
	newPage(): Promise<PlaywrightPage>;
	close(): Promise<void>;
}

/** The part of a Playwright browser the driver uses. */
export interface PlaywrightBrowser {
	newContext(options: { viewport: { width: number; height: number } }): Promise<PlaywrightContext>;
	close(): Promise<void>;
}

/** The part of the `playwright` module the driver uses. */
export interface PlaywrightModule {
	chromium: { launch(): Promise<PlaywrightBrowser> };
}

/** What {@link createPlaywrightDriver} takes. */
export interface PlaywrightDriverOptions {
	/** The repository root: Playwright is looked up from here, so the CLI needs no copy of its own. */
	repoRoot: string;
	/** Load the module; the repository's own `playwright` by default. A test passes a fake. */
	load?: (repoRoot: string) => Promise<unknown>;
}
