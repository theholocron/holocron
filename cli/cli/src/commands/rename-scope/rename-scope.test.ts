import { describe, expect, it } from "vitest";

import { collectPackageNames, resolveScope, ScopeError, scopeVariants } from "./index.js";

describe("resolveScope", () => {
	it("takes the org when no scope is given", () => {
		expect(resolveScope(undefined, "acme")).toBe("acme");
	});

	it("takes --scope with or without the @, and trims it", () => {
		expect(resolveScope("@widgets", "acme")).toBe("widgets");
		expect(resolveScope(" widgets ", "acme")).toBe("widgets");
	});

	it("refuses a scope npm would refuse, naming what was given", () => {
		const err = (() => {
			try {
				resolveScope("Bad Scope", "acme");
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ScopeError);
		expect((err as ScopeError).message).toMatch(/"Bad Scope" is not an npm scope/);
	});

	it("names the org when the org is the bad one", () => {
		expect(() => resolveScope(undefined, "UPPER")).toThrow(/"UPPER" is not an npm scope/);
	});
});

describe("collectPackageNames", () => {
	const files: Record<string, string> = {
		"/r/package.json": JSON.stringify({ name: "@theholocron/monorepo-template" }),
		"/r/packages/a/package.json": JSON.stringify({ name: "@theholocron/package-a" }),
		"/r/other/package.json": JSON.stringify({ name: "@elsewhere/x" }),
		"/r/unnamed/package.json": JSON.stringify({ private: true }),
		"/r/broken/package.json": "{",
		"/r/missing/package.json": "",
		"/r/README.md": "@theholocron/not-a-manifest",
	};
	const readFile = (p: string): string => {
		if (p.includes("missing")) throw new Error("ENOENT");
		return files[p] as string;
	};

	it("lists the template-scope names of the package.json files and ignores the rest", () => {
		expect(
			collectPackageNames({
				dir: "/r",
				walkFiles: () => Object.keys(files),
				readFile,
				templateScope: "theholocron",
			})
		).toEqual(["@theholocron/monorepo-template", "@theholocron/package-a"]);
	});
});

describe("scopeVariants", () => {
	const input = {
		packageNames: [
			"@theholocron/monorepo-template",
			"@theholocron/monorepo-template-site",
			"@theholocron/package-a",
			"@theholocron/package-a",
		],
		templateSlug: "monorepo-template",
		name: "my-repo",
		scope: "acme",
		templateScope: "theholocron",
	};

	it("moves every name to the scope, longest first, once each", () => {
		expect(scopeVariants(input)).toEqual([
			["@theholocron/monorepo-template-site", "@acme/my-repo-site"],
			["@theholocron/monorepo-template", "@acme/my-repo"],
			["@theholocron/package-a", "@acme/package-a"],
		]);
	});

	it("lists nothing for a template with no packages of its own", () => {
		expect(scopeVariants({ ...input, packageNames: [] })).toEqual([]);
	});
});
