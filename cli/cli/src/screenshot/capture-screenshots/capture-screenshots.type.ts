import type { Auth } from "../../plugin/index.js";
import type { ScreenshotJob } from "../screenshot-jobs/index.js";

/** One browser context at one viewport: what a capture needs of a page, so a test can stand in a fake for the real browser. */
export interface ScreenshotSession {
	/** Open an address and wait for the page to settle. */
	goto(url: string): Promise<void>;
	/** Wait until the page's path is no longer `from`, within `timeoutMs`; `false` when it never left. */
	waitForPathChange(from: string, timeoutMs: number): Promise<boolean>;
	/** How many elements are marked `data-redacted="true"`. */
	redactedCount(): Promise<number>;
	/** The picture of the page, with every `data-redacted="true"` element covered, animations off. */
	screenshot(): Promise<Uint8Array>;
	/** Close the context. */
	close(): Promise<void>;
}

/** A browser: opens a session per viewport. */
export interface ScreenshotDriver {
	/** Open a session at a viewport (CSS pixels). */
	open(viewport: { width: number; height: number }): Promise<ScreenshotSession>;
	/** Close the browser. */
	close(): Promise<void>;
}

/** What {@link captureScreenshots} needs. */
export interface CaptureScreenshotsInput {
	/** The pages to capture. */
	jobs: readonly ScreenshotJob[];
	/** The browser. */
	driver: ScreenshotDriver;
	/** The `auth` provider's ticket methods; needed only when a job signs in. */
	auth?: Pick<Auth, "providerName" | "createSignInToken" | "revokeSignInToken">;
	/** How long to wait for a signed-in page to leave the sign-in path, in milliseconds (default 20000). */
	signInTimeoutMs?: number;
}

/** What happened to one page. */
export type CaptureResult =
	| { job: ScreenshotJob; status: "ok"; png: Uint8Array; redacted: number }
	| { job: ScreenshotJob; status: "fail"; message: string };
