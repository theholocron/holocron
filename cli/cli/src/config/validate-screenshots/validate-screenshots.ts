import { ConfigError } from "@theholocron/kyber/config";

import type { ScreenshotsConfig } from "../config/index.js";

/** The ending every committed screenshot has, so it is found beside the source and never mistaken for another image. */
export const SCREENSHOT_SUFFIX = ".screenshot.png";

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const isPositiveInteger = (value: unknown): boolean =>
	typeof value === "number" && Number.isInteger(value) && value > 0;

/**
 * Check the `screenshots` block (spec `tool-screenshot-command`): every app has pages, every page names a
 * `<name>.screenshot.png` inside the repository and a path that starts with `/`, no two pages share a file, and the
 * optional app fields have the right type.
 *
 * @param screenshots - The config's top-level `screenshots` block, if it has one.
 * @throws {ConfigError} Naming the path of the first problem.
 */
export function validateScreenshots(screenshots: ScreenshotsConfig | undefined): void {
	if (screenshots === undefined) return;
	if (!isObject(screenshots) || !isObject(screenshots.apps) || Object.keys(screenshots.apps).length === 0) {
		throw new ConfigError(
			"`screenshots.apps` must name at least one app (for example `{ web: { pages: [...] } }`)"
		);
	}
	const seen = new Map<string, string>();
	for (const [name, app] of Object.entries(screenshots.apps)) {
		const at = `screenshots.apps.${name}`;
		if (!isObject(app)) throw new ConfigError(`\`${at}\` must be an object with a \`pages\` list`);
		if (!Array.isArray(app.pages) || app.pages.length === 0) {
			throw new ConfigError(`\`${at}.pages\` must list at least one page`);
		}
		if (app.baseUrl !== undefined && (typeof app.baseUrl !== "string" || !/^https?:\/\//.test(app.baseUrl))) {
			throw new ConfigError(`\`${at}.baseUrl\` must be an http or https URL, got ${JSON.stringify(app.baseUrl)}`);
		}
		if (app.signInPath !== undefined && (typeof app.signInPath !== "string" || !app.signInPath.startsWith("/"))) {
			throw new ConfigError(
				`\`${at}.signInPath\` must be a path starting with "/", got ${JSON.stringify(app.signInPath)}`
			);
		}
		if (app.user !== undefined && (typeof app.user !== "string" || app.user.trim() === "")) {
			throw new ConfigError(
				`\`${at}.user\` must be the auth provider's id for the test user, got an empty value`
			);
		}
		if (
			app.viewport !== undefined &&
			(!isObject(app.viewport) ||
				!isPositiveInteger(app.viewport.width) ||
				!isPositiveInteger(app.viewport.height))
		) {
			throw new ConfigError(`\`${at}.viewport\` must be { width, height }, both whole numbers above zero`);
		}
		app.pages.forEach((page, index) => {
			const where = `${at}.pages[${index}]`;
			if (!isObject(page)) throw new ConfigError(`\`${where}\` must be an object with a \`file\` and a \`path\``);
			if (
				typeof page.file !== "string" ||
				!page.file.endsWith(SCREENSHOT_SUFFIX) ||
				page.file === SCREENSHOT_SUFFIX
			) {
				throw new ConfigError(
					`\`${where}.file\` must be a path ending in "${SCREENSHOT_SUFFIX}", got ${JSON.stringify(page.file)}`
				);
			}
			if (page.file.startsWith("/") || page.file.split("/").includes("..")) {
				throw new ConfigError(`\`${where}.file\` must stay inside the repository, got "${page.file}"`);
			}
			if (typeof page.path !== "string" || !page.path.startsWith("/")) {
				throw new ConfigError(`\`${where}.path\` must start with "/", got ${JSON.stringify(page.path)}`);
			}
			for (const flag of ["auth", "redacts"] as const) {
				if (page[flag] !== undefined && typeof page[flag] !== "boolean") {
					throw new ConfigError(
						`\`${where}.${flag}\` must be true or false, got ${JSON.stringify(page[flag])}`
					);
				}
			}
			if (page.auth === true && !app.user) {
				throw new ConfigError(`\`${where}\` signs in, so \`${at}.user\` must name the test user`);
			}
			const owner = seen.get(page.file);
			if (owner !== undefined) {
				throw new ConfigError(`\`${where}.file\` "${page.file}" is already the file of ${owner}`);
			}
			seen.set(page.file, where);
		});
	}
}
