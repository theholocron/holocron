import type { ScreenshotsConfig } from "../../config/index.js";
import type { ScreenshotJob, ScreenshotJobsOptions } from "./screenshot-jobs.type.js";

/** The address an app is taken to run at when neither the config nor a flag names one: its dev server. */
export const DEFAULT_BASE_URL = "http://localhost:3000";
/** The viewport used when an app names none. */
export const DEFAULT_VIEWPORT = { width: 1280, height: 800 } as const;
/** The sign-in page used when an app names none. */
export const DEFAULT_SIGN_IN_PATH = "/login";

/**
 * The pages to capture, one job each, in the order the config lists them.
 *
 * @param config - The validated `screenshots` block.
 * @param options - An app to limit to and an address that replaces the config's.
 * @throws {Error} When `options.app` names no app of the config.
 */
export function screenshotJobs(config: ScreenshotsConfig, options: ScreenshotJobsOptions = {}): ScreenshotJob[] {
	const names = Object.keys(config.apps);
	if (options.app !== undefined && !names.includes(options.app)) {
		throw new Error(`no app "${options.app}" in \`screenshots.apps\` (it has ${names.join(", ")})`);
	}
	return names
		.filter((name) => options.app === undefined || name === options.app)
		.flatMap((name) => {
			const app = config.apps[name]!;
			const baseUrl = (options.baseUrl ?? app.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
			return app.pages.map((page): ScreenshotJob => ({
				app: name,
				file: page.file,
				path: page.path,
				url: `${baseUrl}${page.path}`,
				auth: page.auth === true,
				redacts: page.redacts === true,
				viewport: app.viewport ?? { ...DEFAULT_VIEWPORT },
				baseUrl,
				signInPath: app.signInPath ?? DEFAULT_SIGN_IN_PATH,
				...(app.user ? { user: app.user } : {}),
			}));
		});
}
