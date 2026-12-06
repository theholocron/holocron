import path from "node:path";

import { describe, expect, it } from "vitest";

import { findCheckout } from "./find-checkout.js";

const has = (...dirs: string[]) => {
	const gits = new Set(dirs.map((d) => path.join(d, ".git")));
	return (p: string) => gits.has(p);
};

describe("findCheckout", () => {
	it("names the folder itself when it is a checkout", () => {
		expect(findCheckout("/work/repo", has("/work/repo"))).toBe(path.resolve("/work/repo"));
	});

	it("names the nearest checkout above the folder", () => {
		expect(findCheckout("/work/repo/packages/x", has("/work/repo", "/"))).toBe(path.resolve("/work/repo"));
	});

	it("is undefined when no folder up to the root is a checkout", () => {
		expect(findCheckout("/work/plain", has())).toBeUndefined();
	});

	it("reads the real file system by default", () => {
		expect(findCheckout("/")).toBeUndefined();
	});
});
