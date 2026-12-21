/** One page to capture: a {@link ScreenshotPage} resolved against its app (spec `tool-screenshot-command`). */
export interface ScreenshotJob {
	/** The app's name in `screenshots.apps`. */
	app: string;
	/** The picture's file, from the repository root. */
	file: string;
	/** The path on the app. */
	path: string;
	/** The full address to open. */
	url: string;
	/** Sign in as the app's test user before opening the page. */
	auth: boolean;
	/** The page must have at least one element marked `data-redacted="true"`. */
	redacts: boolean;
	/** The browser viewport in CSS pixels. */
	viewport: { width: number; height: number };
	/** The app's address (no trailing slash). */
	baseUrl: string;
	/** The app's sign-in page, where the ticket is redeemed. */
	signInPath: string;
	/** The auth provider's id for the test user, when the app names one. */
	user?: string;
}

/** What {@link screenshotJobs} takes beside the config. */
export interface ScreenshotJobsOptions {
	/** Only this app's pages. */
	app?: string;
	/** Use this address for every app (a preview or a dev tunnel) instead of the config's `baseUrl`. */
	baseUrl?: string;
}
