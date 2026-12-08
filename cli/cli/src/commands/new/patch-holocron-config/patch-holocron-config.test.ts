import { describe, expect, it } from "vitest";

import { patchHolocronConfig } from "./patch-holocron-config.js";

const TEMPLATE = [
	`export default defineConfig({`,
	`\t...preset,`,
	`\tdescription: "<description>",`,
	`\thomepage: "<homepage>",`,
	`\trepo: {`,
	`\t\t...preset.repo,`,
	`\t\tname: "theholocron/node-template",`,
	`\t\ttopics: ["nodejs"],`,
	`\t\tproperties: {`,
	`\t\t\t...preset.repo?.properties,`,
	`\t\t\tuses_external_packages: false,`,
	`\t\t},`,
	`\t},`,
	`\ttasks: [...preset.tasks, "lint:unused"],`,
	`\tproviders: {`,
	`\t\t...preset.providers,`,
	`\t\tsecrets: "github",`,
	`\t},`,
	`\tagent: "claude",`,
	`\tskills: ["git-safety"],`,
	`});`,
	``,
].join("\n");

const BASE = { name: "my-repo", type: "node" };

describe("patchHolocronConfig", () => {
	it("changes nothing but the name of the repo when given no answers", () => {
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, org: "acme" })).toBe(
			TEMPLATE.replace("theholocron/node-template", "acme/my-repo")
		);
	});

	it("defaults the organization", () => {
		expect(patchHolocronConfig(TEMPLATE, BASE)).toContain(`name: "theholocron/my-repo",`);
	});

	it("sets the description, the homepage and the topics, quoted", () => {
		const out = patchHolocronConfig(TEMPLATE, {
			...BASE,
			description: 'It has "quotes"',
			homepage: "https://x.example.com",
			topics: ["a", "b"],
		});
		expect(out).toContain(String.raw`description: "It has \"quotes\"",`);
		expect(out).toContain(`homepage: "https://x.example.com",`);
		expect(out).toContain(`topics: ["a", "b"],`);
		expect(out).toContain(`"lint:unused"`);
	});

	it("wraps a list that would pass the print width, one item a line, as Prettier does", () => {
		const topics = Array.from({ length: 12 }, (_, i) => `topic-number-${i}`);
		const out = patchHolocronConfig(TEMPLATE, { ...BASE, topics });
		expect(out).toContain(`\t\ttopics: [\n\t\t\t"topic-number-0",\n`);
		expect(out).toContain(`\t\t\t"topic-number-11",\n\t\t],\n`);
		const skills = Array.from({ length: 9 }, (_, i) => `a-skill-name-${i}`);
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, skills })).toContain(`\tskills: [\n\t\t"a-skill-name-0",\n`);
	});

	it("keeps the template's topics when none are given", () => {
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, topics: [] })).toContain(`topics: ["nodejs"],`);
	});

	it("inserts the protection after the name, and says nothing for strict", () => {
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, protection: "relaxed" })).toContain(
			`name: "theholocron/my-repo",\n\t\tprotection: "relaxed",\n\t\ttopics`
		);
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, protection: "strict" })).not.toContain("protection");
	});

	it("replaces a property the template has and adds one it lacks", () => {
		const out = patchHolocronConfig(TEMPLATE, {
			...BASE,
			usesExternalPackages: true,
			openSource: false,
			runtimeEnvironment: "browser",
		});
		expect(out).toContain("\t\t\tuses_external_packages: true,");
		expect(out).not.toContain("uses_external_packages: false");
		expect(out).toContain("\t\t\t...preset.repo?.properties,\n");
		expect(out).toContain("\t\t\topen_source: false,");
		expect(out).toContain(`\t\t\truntime_environment: "browser",`);
	});

	it("adds a properties block that spreads the preset's to a template that has none", () => {
		const bare = TEMPLATE.replace(
			/\t\tproperties: \{\n\t\t\t\.\.\.preset\.repo\?\.properties,\n\t\t\tuses_external_packages: false,\n\t\t\},\n/,
			""
		);
		const out = patchHolocronConfig(bare, { ...BASE, openSource: false, usesExternalPackages: true });
		expect(out).toContain(
			"\t\t...preset.repo,\n\t\tproperties: {\n\t\t\t...preset.repo?.properties,\n\t\t\tuses_external_packages: true,\n\t\t\topen_source: false,\n\t\t},"
		);
		expect(patchHolocronConfig(bare, BASE)).not.toContain("properties");
	});

	it("leaves the runtime environment alone when it is node", () => {
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, runtimeEnvironment: "node" })).not.toContain(
			"runtime_environment"
		);
	});

	it.each([
		[
			{ vaultProvider: "doppler", vaultProject: "p", vaultConfig: "c" },
			`vault: ["doppler", { project: "p", config: "c" }],`,
		],
		[{ vaultProvider: "doppler" }, `vault: ["doppler", { project: "my-repo", config: "dev" }],`],
		[{ vaultProvider: "1password" }, `vault: ["1password", { vault: "my-repo" }],`],
		[{ vaultProvider: "infisical", vaultProject: "p" }, `vault: ["infisical", { project: "p" }],`],
		[{ vaultProvider: "infisical" }, `vault: ["infisical", { project: "my-repo" }],`],
		[{ vaultProvider: "1password", vaultProject: "v" }, `vault: ["1password", { vault: "v" }],`],
		[{ deploymentProvider: "vercel" }, `deployment: "vercel",`],
	] as const)("adds the provider choice %j after the preset's providers", (choice, line) => {
		expect(patchHolocronConfig(TEMPLATE, { ...BASE, ...choice })).toContain(
			`\t\t...preset.providers,\n\t\t${line}`
		);
	});

	it("says nothing for no vault and no deployment", () => {
		const out = patchHolocronConfig(TEMPLATE, { ...BASE, vaultProvider: "none", deploymentProvider: "none" });
		expect(out).not.toContain("vault");
		expect(out).not.toContain("deployment");
	});

	it("replaces a vault the template already has", () => {
		const withVault = TEMPLATE.replace(`\t\tsecrets: "github",`, `\t\tvault: ["doppler", { project: "x" }],`);
		const out = patchHolocronConfig(withVault, { ...BASE, vaultProvider: "1password" });
		expect(out).toContain(`vault: ["1password", { vault: "my-repo" }],`);
		expect(out).not.toContain("doppler");
	});

	it("sets the agent and the skills, and removes the agent for none", () => {
		const out = patchHolocronConfig(TEMPLATE, { ...BASE, agent: "claude", skills: ["a", "b"] });
		expect(out).toContain(`\tagent: "claude",`);
		expect(out).toContain(`\tskills: ["a", "b"],`);
		const none = patchHolocronConfig(TEMPLATE, { ...BASE, agent: "none", skills: [] });
		expect(none).not.toContain("agent");
		expect(none).toContain(`skills: ["git-safety"],`);
	});

	it("adds an agent and skills a template lacks before the end, and removes none it lacks", () => {
		const bare = TEMPLATE.replace(`\tagent: "claude",\n\tskills: ["git-safety"],\n`, "");
		const out = patchHolocronConfig(bare, { ...BASE, agent: "claude", skills: ["a"] });
		expect(out).toContain(`\t},\n\tagent: "claude",\n\tskills: ["a"],\n});`);
		expect(patchHolocronConfig(bare, { ...BASE, agent: "none" })).toBe(patchHolocronConfig(bare, BASE));
	});

	it("names a field it cannot find", () => {
		const cases: Array<[string, Parameters<typeof patchHolocronConfig>[1], string]> = [
			[TEMPLATE.replace(/\tdescription: .*\n/, ""), { ...BASE, description: "d" }, "description"],
			[TEMPLATE.replace(/\thomepage: .*\n/, ""), { ...BASE, homepage: "h" }, "homepage"],
			[TEMPLATE.replace(/\t\tname: .*\n/, ""), BASE, "name"],
			[TEMPLATE.replace(/\t\ttopics: .*\n/, ""), { ...BASE, topics: ["a"] }, "topics"],
			[
				TEMPLATE.replace(/\t\t\t\.\.\.preset\.repo\?\.properties,\n/, "").replace(
					/\t\t\.\.\.preset\.repo,\n/,
					""
				),
				{ ...BASE, openSource: true },
				"preset.repo",
			],
			[
				TEMPLATE.replace(/\t\t\.\.\.preset\.providers,\n/, ""),
				{ ...BASE, deploymentProvider: "vercel" },
				"preset.providers",
			],
		];
		for (const [source, opts, field] of cases) {
			const err = (() => {
				try {
					patchHolocronConfig(source, opts);
				} catch (e) {
					return e;
				}
			})();
			expect((err as Error).message).toContain(field);
		}
	});

	it("names the end of the file when a key cannot be added", () => {
		const err = (() => {
			try {
				patchHolocronConfig(`\t\tname: "x/y",\n`, { ...BASE, agent: "claude" });
			} catch (e) {
				return e;
			}
		})();
		expect((err as Error).message).toContain("});");
	});
});
