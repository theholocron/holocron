import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { runSetup } from "./run-setup.js";

let root: string;
beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), "setup-grants-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

function setup(withGrants: boolean) {
	const grantSecretAccess = vi.fn(async (_org: string, names: string[]) =>
		Object.fromEntries(names.map((n) => [n, "granted" as const]))
	);
	const loaded: LoadedConfig = {
		resolved: resolveConfig({
			name: "demo",
			providers: { secrets: "github" },
			repo: withGrants ? { secrets: { grant: [{ org: "acme", keys: ["HOLOCRON_FERN_TOKEN"] }] } } : {},
		}),
		filepath: join(root, "holocron.config.json"),
	};
	const modules: Record<string, unknown> = {
		"@theholocron/holocron-plugin-github": {
			createPlugin: () => ({
				name: "github",
				capabilities: {
					secrets: () => ({ providerName: "github", key: "secrets", grantSecretAccess }),
				},
			}),
		},
	};
	const loader = new PluginLoader(loaded.resolved, { repoRoot: root, repo: "acme/demo" }, (async (pkg: string) => {
		if (!(pkg in modules)) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return modules[pkg];
	}) as unknown as PluginImporter);
	const lines: string[] = [];
	const report = runSetup({
		loaded,
		context: { repoRoot: root, dryRun: false },
		loader,
		print: (l) => void lines.push(l),
	});
	return { report, grantSecretAccess, lines };
}

describe("runSetup secret access", () => {
	it("adds this repository to the readers of the secrets the config names, under a secret access section", async () => {
		const { report, grantSecretAccess, lines } = setup(true);
		const rows = (await report).steps.filter((s) => s.step.startsWith("read acme secret"));
		expect(rows.map((r) => [r.step, r.status])).toEqual([["read acme secret HOLOCRON_FERN_TOKEN", "ok"]]);
		expect(grantSecretAccess).toHaveBeenCalledWith("acme", ["HOLOCRON_FERN_TOKEN"]);
		expect(lines.some((l) => l.includes("secret access"))).toBe(true);
	});

	it("has no secret access section when the config declares no grants", async () => {
		const { report, grantSecretAccess, lines } = setup(false);
		expect((await report).steps.filter((s) => s.step.startsWith("read acme secret"))).toEqual([]);
		expect(grantSecretAccess).not.toHaveBeenCalled();
		expect(lines.some((l) => l.includes("secret access"))).toBe(false);
	});
});
