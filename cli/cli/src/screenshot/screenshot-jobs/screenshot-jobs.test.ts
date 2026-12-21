import { describe, expect, it } from "vitest";

import type { ScreenshotsConfig } from "../../config/index.js";
import { DEFAULT_BASE_URL, DEFAULT_SIGN_IN_PATH, DEFAULT_VIEWPORT, screenshotJobs } from "./screenshot-jobs.js";

const config: ScreenshotsConfig = {
	apps: {
		web: {
			baseUrl: "https://web.preview.example.dev/",
			viewport: { width: 390, height: 844 },
			signInPath: "/signin",
			user: "user_1",
			pages: [
				{ file: "a/login.screenshot.png", path: "/login" },
				{ file: "a/favorites.screenshot.png", path: "/favorites", auth: true, redacts: true },
			],
		},
		admin: { pages: [{ file: "b/home.screenshot.png", path: "/" }] },
	},
};

describe("screenshotJobs", () => {
	it("makes one job per page, resolved against its app, in config order", () => {
		const jobs = screenshotJobs(config);
		expect(jobs.map((j) => j.file)).toEqual([
			"a/login.screenshot.png",
			"a/favorites.screenshot.png",
			"b/home.screenshot.png",
		]);
		expect(jobs[1]).toEqual({
			app: "web",
			file: "a/favorites.screenshot.png",
			path: "/favorites",
			url: "https://web.preview.example.dev/favorites",
			auth: true,
			redacts: true,
			viewport: { width: 390, height: 844 },
			baseUrl: "https://web.preview.example.dev",
			signInPath: "/signin",
			user: "user_1",
		});
	});

	it("falls back to the dev server, the desktop viewport and /login, and leaves out an unset user", () => {
		const [job] = screenshotJobs(config, { app: "admin" });
		expect(job).toEqual({
			app: "admin",
			file: "b/home.screenshot.png",
			path: "/",
			url: `${DEFAULT_BASE_URL}/`,
			auth: false,
			redacts: false,
			viewport: DEFAULT_VIEWPORT,
			baseUrl: DEFAULT_BASE_URL,
			signInPath: DEFAULT_SIGN_IN_PATH,
		});
		expect(job).not.toHaveProperty("user");
	});

	it("takes the address of a flag over the config's, for every app", () => {
		const jobs = screenshotJobs(config, { baseUrl: "http://localhost:4000/" });
		expect(jobs.map((j) => j.url)).toEqual([
			"http://localhost:4000/login",
			"http://localhost:4000/favorites",
			"http://localhost:4000/",
		]);
	});

	it("refuses an app the config does not have, naming the ones it has", () => {
		expect(() => screenshotJobs(config, { app: "native" })).toThrow(/no app "native".*web, admin/);
	});
});
