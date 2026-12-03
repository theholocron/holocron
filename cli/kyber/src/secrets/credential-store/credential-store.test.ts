import { afterEach, describe, expect, it, vi } from "vitest";

import {
	clearCredentials,
	deferCredentials,
	findCredential,
	getCredential,
	hasCredentials,
	setCredentials,
} from "./credential-store.js";

afterEach(clearCredentials);

describe("credential store", () => {
	it("returns undefined when nothing was set", () => {
		expect(getCredential("HOLOCRON_ORG_TOKEN")).toBeUndefined();
	});

	it("returns a value by name", () => {
		setCredentials("1password:Holocron", { HOLOCRON_ORG_TOKEN: "abc" });
		expect(getCredential("HOLOCRON_ORG_TOKEN")).toBe("abc");
	});

	it("tries the names in the order given", () => {
		setCredentials("a", { GH_TOKEN: "vendor", HOLOCRON_READ_TOKEN: "own" });
		expect(getCredential("HOLOCRON_READ_TOKEN", "GH_TOKEN")).toBe("own");
		expect(getCredential("MISSING", "GH_TOKEN")).toBe("vendor");
	});

	it("takes the first source that has a value, in the order they were set", () => {
		setCredentials("first", { T: "one" });
		setCredentials("second", { T: "two", U: "u" });
		expect(getCredential("T")).toBe("one");
		expect(getCredential("U")).toBe("u");
	});

	it("skips an empty value", () => {
		setCredentials("first", { T: "" });
		setCredentials("second", { T: "two" });
		expect(getCredential("T")).toBe("two");
	});

	it("says which source and which name a value came from", () => {
		setCredentials("dotenv:/repo", { OTHER: "x" });
		setCredentials("1password:Holocron", { CLOUDFLARE_API_TOKEN: "tok" });
		expect(findCredential("HOLOCRON_CLOUDFLARE_TOKEN", "CLOUDFLARE_API_TOKEN")).toEqual({
			value: "tok",
			source: "1password:Holocron",
			name: "CLOUDFLARE_API_TOKEN",
		});
		expect(findCredential("MISSING")).toBeUndefined();
	});

	it("replaces a source that is set again", () => {
		setCredentials("a", { T: "old" });
		setCredentials("a", { T: "new" });
		expect(getCredential("T")).toBe("new");
	});

	it("says whether a source was set", () => {
		expect(hasCredentials("a")).toBe(false);
		setCredentials("a", {});
		expect(hasCredentials("a")).toBe(true);
	});

	it("forgets everything on clear", () => {
		setCredentials("a", { T: "x" });
		clearCredentials();
		expect(getCredential("T")).toBeUndefined();
		expect(hasCredentials("a")).toBe(false);
	});
});

describe("deferred credentials", () => {
	it("runs a fill only when a lookup misses, once, in the order deferred", () => {
		const order: string[] = [];
		deferCredentials("one", () => {
			order.push("one");
			setCredentials("one", { A: "a" });
		});
		deferCredentials("two", () => {
			order.push("two");
			setCredentials("two", { B: "b" });
		});
		expect(order).toEqual([]);
		expect(hasCredentials("one")).toBe(true);
		expect(getCredential("A")).toBe("a");
		expect(order).toEqual(["one", "two"]);
		expect(getCredential("NOPE")).toBeUndefined();
		expect(order).toEqual(["one", "two"]);
	});

	it("does not run a fill for a value a source already read has", () => {
		const fill = vi.fn();
		setCredentials("env", { A: "a" });
		deferCredentials("later", fill);
		expect(getCredential("A")).toBe("a");
		expect(fill).not.toHaveBeenCalled();
	});

	it("ignores a key that is already waiting or has run, and a lookup made while a fill runs", () => {
		const fill = vi.fn(() => {
			expect(getCredential("INNER")).toBeUndefined();
			setCredentials("k", { A: "a" });
		});
		deferCredentials("k", fill);
		deferCredentials("k", vi.fn());
		expect(getCredential("A")).toBe("a");
		deferCredentials("k", vi.fn());
		expect(fill).toHaveBeenCalledTimes(1);
		expect(hasCredentials("k")).toBe(true);
	});

	it("is forgotten by clearCredentials", () => {
		const fill = vi.fn();
		deferCredentials("k", fill);
		clearCredentials();
		expect(hasCredentials("k")).toBe(false);
		expect(getCredential("A")).toBeUndefined();
		expect(fill).not.toHaveBeenCalled();
	});
});
