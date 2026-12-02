import { describe, expect, it } from "vitest";

import { tryEnvironmentsSync } from "./try-environments-sync.js";

const notFound = Object.assign(new Error("no"), { status: 404 });

describe("tryEnvironmentsSync", () => {
	it("collects what exists, stays silent on a missing optional one and names a missing required one", () => {
		const tried = tryEnvironmentsSync(
			[
				{ name: "a", optional: false },
				{ name: "b", optional: true },
				{ name: "c", optional: false },
			],
			(name) => {
				if (name !== "a") throw notFound;
				return 1;
			}
		);
		expect(tried).toEqual({ found: [{ name: "a", result: 1 }], missing: ["c"] });
	});

	it("throws any error that is not a 404", () => {
		expect(() =>
			tryEnvironmentsSync([{ name: "a", optional: false }], () => {
				throw new Error("boom");
			})
		).toThrow("boom");
	});

	it("throws a thrown null as it is", () => {
		expect(() =>
			tryEnvironmentsSync([{ name: "a", optional: false }], () => {
				// eslint-disable-next-line @typescript-eslint/only-throw-error
				throw null;
			})
		).toThrow();
	});
});
