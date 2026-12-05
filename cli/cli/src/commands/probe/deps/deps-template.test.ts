import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { checkDeps } from "./check-deps.js";
import { planDeps } from "./plan-deps.js";
import { workspaceDirs } from "./workspace-dirs.js";

describe("a repo made from a template (root plus packages, `.` listed)", () => {
	const root = mkdtempSync(join(tmpdir(), "deps-probe-template-"));
	afterAll(() => {
		rmSync(root, { recursive: true });
	});

	const manifest = (dir: string, json: unknown): void => {
		mkdirSync(join(root, dir), { recursive: true });
		writeFileSync(join(root, dir, "package.json"), JSON.stringify(json));
	};
	const base = [
		"packages:",
		'  - "."',
		'  - "packages/*"',
		"",
		"catalog:",
		"  turbo: ^2.10.0",
		"  vitest: ^4.1.0",
		"",
		"catalogs:",
		"  holocron:",
		'    "@theholocron/cli": ^5.4.0',
		"  packages:",
		"    tsdown: ^0.23.0",
	];
	const write = (yaml: string[]): void => writeFileSync(join(root, "pnpm-workspace.yaml"), yaml.join("\n") + "\n");
	const rootManifest = (devDependencies: Record<string, string>): void =>
		manifest("", { name: "root", devDependencies });

	write(base);
	rootManifest({ "@theholocron/cli": "catalog:holocron", turbo: "catalog:", vitest: "catalog:" });
	manifest("packages/a", { name: "a", devDependencies: { tsdown: "catalog:packages", vitest: "catalog:" } });

	it("lists the root once when `.` is in the packages, so it is no group of its own", () => {
		expect(workspaceDirs(root, readFileSync(join(root, "pnpm-workspace.yaml"), "utf8"))).toEqual([
			"",
			"packages/a",
		]);
	});

	it("lets the root's own tooling sit in the named catalog it already uses", () => {
		expect(checkDeps(planDeps(root))).toEqual([]);
		expect(planDeps(root).wanted["holocron"]).toEqual({ "@theholocron/cli": "^5.4.0" });
	});

	it("still wants a root-only dependency with a literal version in the default catalog", () => {
		rootManifest({ "@theholocron/cli": "catalog:holocron", turbo: "^2.10.12", vitest: "catalog:" });
		const problems = checkDeps(planDeps(root));
		expect(problems.some((p) => p.includes("devDependencies.turbo") && p.includes('use "catalog:"'))).toBe(true);
	});

	it("accepts the default catalog written out as catalog:default", () => {
		rootManifest({ "@theholocron/cli": "catalog:holocron", turbo: "catalog:default", vitest: "catalog:" });
		expect(checkDeps(planDeps(root))).toEqual([]);
	});

	it("keeps a dependency that a package also uses in the default catalog", () => {
		write([...base, "    vitest: ^4.1.0"]);
		rootManifest({ "@theholocron/cli": "catalog:holocron", turbo: "catalog:", vitest: "catalog:holocron" });
		const problems = checkDeps(planDeps(root));
		expect(problems.some((p) => p.includes("devDependencies.vitest") && p.includes("belongs in catalog:"))).toBe(
			true
		);
	});
});
