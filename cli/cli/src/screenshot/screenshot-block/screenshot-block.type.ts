/** How a page's picture compares with the base commit's. */
export type ScreenshotChange = "new" | "changed" | "unchanged";

/** One page in the pull request body's block. */
export interface ScreenshotRow {
	/** The app's name. */
	app: string;
	/** The page's path on the app. */
	path: string;
	/** The picture's file, from the repository root. */
	file: string;
	/** `new` has no file at the base commit; `unchanged` is left out of the table. */
	change: ScreenshotChange;
}

/** What {@link renderScreenshotBlock} takes. */
export interface ScreenshotBlockInput {
	/** The pages, in config order. */
	rows: readonly ScreenshotRow[];
	/** `owner/name`, for the links. */
	repo: string;
	/** The base commit: a "before" picture is the file at this commit. */
	baseSha: string;
	/** The pull request's head commit: an "after" picture is the file at this commit. */
	headSha: string;
	/** Add the "before" column. */
	showBefore?: boolean;
}
