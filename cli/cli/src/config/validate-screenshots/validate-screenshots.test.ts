import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import type { ScreenshotsConfig } from "../config/index.js";
import { validateScreenshots } from "./validate-screenshots.js";

const page = { file: "apps/web/app/login/login.screenshot.png", path: "/login" };
const config = (over: Record<string, unknown> = {}, pages: unknown[] = [page]): ScreenshotsConfig =>
	({ apps: { web: { pages, ...over } } }) as ScreenshotsConfig;

function message(value: unknown): string {
	try {
		validateScreenshots(value as ScreenshotsConfig);
	} catch (e) {
		expect(e).toBeInstanceOf(ConfigError);
		return (e as ConfigError).message;
	}
	return "";
}

describe("validateScreenshots", () => {
	it("accepts no block and a full one", () => {
		expect(() => validateScreenshots(undefined)).not.toThrow();
		expect(() =>
			validateScreenshots(
				config(
					{
						baseUrl: "http://localhost:3000",
						viewport: { width: 1280, height: 800 },
						signInPath: "/login",
						user: "user_1",
					},
					[page, { file: "a/b.screenshot.png", path: "/favorites", auth: true, redacts: true }]
				)
			)
		).not.toThrow();
	});

	it("needs at least one app, an object for each, and pages in it", () => {
		expect(message({})).toMatch(/screenshots\.apps/);
		expect(message({ apps: {} })).toMatch(/screenshots\.apps/);
		expect(message({ apps: { web: "x" } })).toMatch(/screenshots\.apps\.web` must be an object/);
		expect(message(config({}, []))).toMatch(/pages` must list at least one page/);
		expect(message(config({ pages: "x" }, "x" as never))).toMatch(/pages/);
	});

	it("checks the optional app fields", () => {
		expect(message(config({ baseUrl: "localhost:3000" }))).toMatch(/baseUrl/);
		expect(message(config({ signInPath: "login" }))).toMatch(/signInPath/);
		expect(message(config({ user: " " }))).toMatch(/\.user/);
		expect(message(config({ viewport: { width: 0, height: 800 } }))).toMatch(/viewport/);
		expect(message(config({ viewport: "big" }))).toMatch(/viewport/);
	});

	it("checks each page's file, path and flags", () => {
		expect(message(config({}, ["x"]))).toMatch(/pages\[0\]` must be an object/);
		expect(message(config({}, [{ file: "a.png", path: "/x" }]))).toMatch(
			/must be a path ending in ".screenshot.png"/
		);
		expect(message(config({}, [{ file: ".screenshot.png", path: "/x" }]))).toMatch(/ending in/);
		expect(message(config({}, [{ file: "/abs/a.screenshot.png", path: "/x" }]))).toMatch(/inside the repository/);
		expect(message(config({}, [{ file: "../a.screenshot.png", path: "/x" }]))).toMatch(/inside the repository/);
		expect(message(config({}, [{ file: "a.screenshot.png", path: "x" }]))).toMatch(/must start with "\/"/);
		expect(message(config({}, [{ ...page, redacts: "yes" }]))).toMatch(/redacts` must be true or false/);
		expect(message(config({}, [{ ...page, auth: 1 }]))).toMatch(/auth` must be true or false/);
	});

	it("needs a test user for a page that signs in", () => {
		expect(message(config({}, [{ ...page, auth: true }]))).toMatch(/signs in/);
	});

	it("refuses two pages that share a file", () => {
		expect(message(config({}, [page, { ...page, path: "/other" }]))).toMatch(/already the file of/);
	});
});
