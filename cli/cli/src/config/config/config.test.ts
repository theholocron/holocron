import { describe, expect, it } from "vitest";

import { ConfigError, credentialsEnvironment, resolveConfig, resolveEntry, resolvePluginPackage } from "./config.js";

describe("resolvePluginPackage", () => {
	it("expands a short name to the @theholocron-scoped plugin package", () => {
		expect(resolvePluginPackage("github")).toBe("@theholocron/holocron-plugin-github");
	});
	it("honors a fully-scoped name verbatim", () => {
		expect(resolvePluginPackage("@my-org/holocron-plugin-x")).toBe("@my-org/holocron-plugin-x");
	});
	it("honors a community holocron-plugin-* name verbatim", () => {
		expect(resolvePluginPackage("holocron-plugin-x")).toBe("holocron-plugin-x");
	});
	it("throws on an empty provider name", () => {
		expect(() => resolvePluginPackage("")).toThrow(ConfigError);
	});
});

describe("resolveEntry — single-cardinality capabilities", () => {
	it("parses the short string form", () => {
		const result = resolveEntry("source", "github");
		expect(result).toMatchObject({
			cardinality: "single",
			tuple: {
				provider: "github",
				packageName: "@theholocron/holocron-plugin-github",
				options: {},
			},
		});
	});

	it("parses the tuple form with options", () => {
		const result = resolveEntry("deployment", ["vercel", { team: "rando" }]);
		expect(result).toMatchObject({
			cardinality: "single",
			tuple: {
				provider: "vercel",
				packageName: "@theholocron/holocron-plugin-vercel",
				options: { team: "rando" },
			},
		});
	});

	it("errors when a multi-list is supplied for a single-cardinality capability", () => {
		expect(() => resolveEntry("source", ["github", "gitlab"])).toThrow(ConfigError);
	});
});

describe("resolveEntry — many-cardinality capabilities", () => {
	it("parses an array of short strings", () => {
		const result = resolveEntry("notifications", ["slack", "discord"]);
		expect(result).toEqual({
			cardinality: "many",
			tuples: [
				{ provider: "slack", packageName: "@theholocron/holocron-plugin-slack", options: {} },
				{ provider: "discord", packageName: "@theholocron/holocron-plugin-discord", options: {} },
			],
		});
	});

	it("parses an array of tuples", () => {
		const result = resolveEntry("notifications", [
			["slack", { channel: "#ops" }],
			["discord", { webhook: "env:HOOK" }],
		]);
		expect(result.cardinality).toBe("many");
		if (result.cardinality !== "many") throw new Error("unreachable");
		expect(result.tuples).toHaveLength(2);
		expect(result.tuples[0]).toMatchObject({ provider: "slack", options: { channel: "#ops" } });
		expect(result.tuples[1]).toMatchObject({ provider: "discord", options: { webhook: "env:HOOK" } });
	});

	it("promotes a single tuple to a one-element list", () => {
		const result = resolveEntry("notifications", ["slack", { channel: "#ops" }]);
		expect(result.cardinality).toBe("many");
	});

	it("errors when a short string is supplied for a many-cardinality capability", () => {
		expect(() => resolveEntry("notifications", "slack")).toThrow(ConfigError);
	});

	it("errors when entry is neither a string nor an array", () => {
		// @ts-expect-error — deliberately passing invalid type
		expect(() => resolveEntry("notifications", 42)).toThrow(ConfigError);
	});

	it("errors when an array element is not a string or valid options tuple", () => {
		// @ts-expect-error — deliberately passing invalid element type
		expect(() => resolveEntry("notifications", [{ notAProvider: true }])).toThrow(ConfigError);
	});
});

describe("resolveConfig", () => {
	const minimal = {
		name: "demo",
		providers: {
			vault: "1password" as const,
		},
	};

	it("keeps a valid inline issueTypes list and refuses an invalid one with a ConfigError", () => {
		const issueTypes = [{ name: "Epic", color: "purple" }];
		expect(resolveConfig({ name: "demo", providers: { vault: "1password" }, issueTypes }).issueTypes).toEqual(
			issueTypes
		);
		expect(resolveConfig({ name: "demo", providers: { vault: "1password" } }).issueTypes).toBeUndefined();
		expect(() =>
			resolveConfig({
				name: "demo",
				providers: { vault: "1password" },
				issueTypes: [{ name: "A", color: "teal" }],
			})
		).toThrow(/issueTypes\[0\]: "color" must be one of/);
	});

	it("validates repo.labels with a ConfigError naming the path", () => {
		expect(() =>
			resolveConfig({
				...minimal,
				repo: { labels: { areas: { cli: ["cli/**"] }, scopes: { sentinel: "sentinel" } } },
			})
		).toThrow(/`repo.labels.scopes.sentinel` names the unknown area/);
		expect(() =>
			resolveConfig({ ...minimal, repo: { labels: { areas: { cli: ["cli/**"] }, scopes: { sentinel: "cli" } } } })
		).not.toThrow();
	});

	it("requires name", () => {
		expect(() => resolveConfig({ ...minimal, name: "" })).toThrow(ConfigError);
	});

	it("requires the providers block", () => {
		// @ts-expect-error — deliberately omitting required field
		expect(() => resolveConfig({ name: "x" })).toThrow(ConfigError);
	});

	it("accepts config without vault (vault is no longer required)", () => {
		expect(() => resolveConfig({ name: "demo", providers: { source: "github" } })).not.toThrow();
	});

	it("returns a normalized config with defaults filled in", () => {
		const resolved = resolveConfig(minimal);
		expect(resolved.name).toBe("demo");
		expect(resolved.providers.vault?.cardinality).toBe("single");
		expect(resolved.apps).toEqual([]);
		expect(resolved.doctor).toEqual({});
	});

	it("docs is undefined when not set", () => {
		expect(resolveConfig(minimal).docs).toBeUndefined();
	});

	it("passes the log config through", () => {
		expect(resolveConfig(minimal).log).toBeUndefined();
		expect(resolveConfig({ ...minimal, log: { level: "debug" } }).log).toEqual({ level: "debug" });
	});

	it("passes the log.axiom.dataset opt-in through", () => {
		expect(resolveConfig({ ...minimal, log: { axiom: { dataset: "repo-ds" } } }).log).toEqual({
			axiom: { dataset: "repo-ds" },
		});
	});

	it("passes the telemetry config block through", () => {
		expect(resolveConfig(minimal).telemetry).toBeUndefined();
		expect(resolveConfig({ ...minimal, telemetry: { enabled: false } }).telemetry).toEqual({ enabled: false });
		expect(resolveConfig({ ...minimal, telemetry: { analytics: "none" } }).telemetry).toEqual({
			analytics: "none",
		});
	});

	it("passes syncScripts and holocronScript through", () => {
		expect(resolveConfig(minimal).syncScripts).toBeUndefined();
		expect(resolveConfig(minimal).holocronScript).toBeUndefined();
		const resolved = resolveConfig({
			...minimal,
			syncScripts: false,
			holocronScript: "node packages/cli/dist/cli.mjs",
		});
		expect(resolved.syncScripts).toBe(false);
		expect(resolved.holocronScript).toBe("node packages/cli/dist/cli.mjs");
	});

	it("passes extraRequiredChecks and required task entries through", () => {
		expect(resolveConfig(minimal).extraRequiredChecks).toBeUndefined();
		const resolved = resolveConfig({
			...minimal,
			extraRequiredChecks: ["codecov/patch", "tsdown (every workspace)"],
			tasks: [{ name: "lint", required: true }, "test"],
		});
		expect(resolved.extraRequiredChecks).toEqual(["codecov/patch", "tsdown (every workspace)"]);
		expect(resolved.tasks).toEqual([{ name: "lint", required: true }, "test"]);
	});

	it("throws when docs is set but build is absent", () => {
		expect(() => resolveConfig({ ...minimal, docs: {} })).toThrow(ConfigError);
		expect(() => resolveConfig({ ...minimal, docs: {} })).toThrow("`docs.build` is required");
	});

	it("resolves docs: { build: 'workflow' }", () => {
		const resolved = resolveConfig({ ...minimal, docs: { build: "workflow" } });
		expect(resolved.docs).toEqual({ build: "workflow" });
	});

	it("resolves docs with all fields", () => {
		const resolved = resolveConfig({
			...minimal,
			docs: { build: "workflow", domain: "docs.theholocron.dev", https: true },
		});
		expect(resolved.docs).toEqual({
			build: "workflow",
			domain: "docs.theholocron.dev",
			https: true,
		});
	});

	it("derives homepage from docs.domain when homepage is not explicitly set", () => {
		const resolved = resolveConfig({
			...minimal,
			docs: { build: "workflow", domain: "docs.theholocron.dev" },
		});
		expect(resolved.homepage).toBe("https://docs.theholocron.dev/");
	});

	it("explicit homepage takes precedence over docs.domain derivation", () => {
		const resolved = resolveConfig({
			...minimal,
			homepage: "https://theholocron.dev/",
			docs: { build: "workflow", domain: "docs.theholocron.dev" },
		});
		expect(resolved.homepage).toBe("https://theholocron.dev/");
	});

	it("homepage is undefined when neither homepage nor docs.domain is set", () => {
		expect(resolveConfig(minimal).homepage).toBeUndefined();
	});

	it("passes repoValidation.docsCoverage through, and leaves it unset by default", () => {
		for (const docsCoverage of ["off", "warn", "required"] as const) {
			expect(resolveConfig({ ...minimal, repoValidation: { docsCoverage } }).repoValidation).toEqual({
				docsCoverage,
			});
		}
		expect(resolveConfig(minimal).repoValidation).toBeUndefined();
		expect(resolveConfig({ ...minimal, repoValidation: {} }).repoValidation).toEqual({});
	});

	it("passes ci.aggregate through, and leaves ci unset by default", () => {
		for (const aggregate of ["actions", "sentinel"] as const) {
			expect(resolveConfig({ ...minimal, ci: { aggregate } }).ci).toEqual({ aggregate });
		}
		expect(resolveConfig(minimal).ci).toBeUndefined();
		expect(resolveConfig({ ...minimal, ci: {} }).ci).toEqual({});
	});

	it("rejects a ci.aggregate that is not actions or sentinel, naming the value", () => {
		const err = (() => {
			try {
				resolveConfig({ ...minimal, ci: { aggregate: "Sentinel" as never } });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/ci\.aggregate.*"actions", "sentinel".*"Sentinel"/);
	});

	it("passes ci.pin through and rejects an id that is not a positive integer", () => {
		expect(resolveConfig({ ...minimal, ci: { pin: { integrationId: 42 } } }).ci).toEqual({
			pin: { integrationId: 42 },
		});
		for (const bad of [0, -1, 1.5, "42"]) {
			expect(() => resolveConfig({ ...minimal, ci: { pin: { integrationId: bad as never } } })).toThrow(
				/ci\.pin\.integrationId/
			);
		}
		expect(() => resolveConfig({ ...minimal, ci: { pin: null as never } })).toThrow(/ci\.pin\.integrationId/);
	});

	it("passes ci.dco through and rejects a value that is not a boolean", () => {
		expect(resolveConfig({ ...minimal, ci: { dco: false } }).ci).toEqual({ dco: false });
		expect(() => resolveConfig({ ...minimal, ci: { dco: "no" as never } })).toThrow(/ci\.dco.*true or false/);
	});

	it("passes ci.circleci through and rejects a setting of the wrong kind, naming it", () => {
		const circleci = { mode: "primary" as const, tasks: ["build"], image: "cimg/node:lts", report: false };
		expect(resolveConfig({ ...minimal, ci: { circleci } }).ci).toEqual({ circleci });
		expect(resolveConfig({ ...minimal, ci: { circleci: {} } }).ci).toEqual({ circleci: {} });
		const bad: [unknown, RegExp][] = [
			[{ mode: "standby" }, /ci\.circleci\.mode.*"fallback", "side-by-side", "primary".*"standby"/],
			[{ tasks: "build" }, /ci\.circleci\.tasks/],
			[{ prepare: [1] }, /ci\.circleci\.prepare/],
			[{ image: "" }, /ci\.circleci\.image/],
			[{ resourceClass: 3 }, /ci\.circleci\.resourceClass/],
			[{ report: "yes" }, /ci\.circleci\.report/],
			[{ mode: "side-by-side", backupTasks: "build" }, /ci\.circleci\.backupTasks.*list/],
			[{ backupTasks: ["build"] }, /backupTasks.*side-by-side/],
			[true, /ci\.circleci.*object/],
			[[], /ci\.circleci.*object/],
		];
		for (const [value, message] of bad) {
			expect(() => resolveConfig({ ...minimal, ci: { circleci: value as never } })).toThrow(message);
		}
	});

	it("accepts ci.circleci.aggregateStatuses, and refuses it with a pin, with report off, or of the wrong kind", () => {
		const circleci = { aggregateStatuses: true };
		expect(resolveConfig({ ...minimal, ci: { circleci } }).ci).toEqual({ circleci });
		expect(resolveConfig({ ...minimal, ci: { circleci: { aggregateStatuses: false, report: false } } }).ci).toEqual(
			{
				circleci: { aggregateStatuses: false, report: false },
			}
		);
		expect(() => resolveConfig({ ...minimal, ci: { circleci: { aggregateStatuses: "yes" as never } } })).toThrow(
			/ci\.circleci\.aggregateStatuses.*true or false/
		);
		expect(() => resolveConfig({ ...minimal, ci: { circleci, pin: { integrationId: 7 } } })).toThrow(
			/aggregateStatuses.*ci\.pin/
		);
		expect(() =>
			resolveConfig({ ...minimal, ci: { circleci: { aggregateStatuses: true, report: false } } })
		).toThrow(/aggregateStatuses.*report/);
	});

	it("passes the credentials environment through, and leaves it unset by default", () => {
		expect(resolveConfig({ ...minimal, credentials: { environment: "Demo" } }).credentials).toEqual({
			environment: "Demo",
		});
		expect(resolveConfig(minimal).credentials).toBeUndefined();
	});

	it("passes the dev block through, and leaves it unset by default", () => {
		const dev = {
			environment: "acme/app - dev",
			tunnel: { name: "sentinel-dev", hostname: "sentinel-dev.theholocron.dev" },
			port: 3000,
			command: ["pnpm", "run", "serve"],
		};
		expect(resolveConfig({ ...minimal, dev }).dev).toEqual(dev);
		expect(resolveConfig({ ...minimal, dev: {} }).dev).toEqual({});
		const serve = {
			handler: "./h.ts",
			export: "handle",
			required: ["A"],
			logging: { tokenVar: "T", datasetVar: "D" },
		};
		expect(resolveConfig({ ...minimal, dev: { serve } }).dev).toEqual({ serve });
		expect(resolveConfig(minimal).dev).toBeUndefined();
	});

	it("takes `dev.suspendWhenIdle` as a boolean and refuses anything else", () => {
		expect(resolveConfig({ ...minimal, dev: { suspendWhenIdle: true } }).dev).toEqual({ suspendWhenIdle: true });
		expect(() => resolveConfig({ ...minimal, dev: { suspendWhenIdle: "yes" as never } })).toThrow(
			/`dev.suspendWhenIdle` must be true or false/
		);
	});

	it("passes the githubApps list through, and leaves it unset by default", () => {
		const githubApps = [{ name: "Sentinel", manifest: "m.json", environment: "Sentinel" }];
		expect(resolveConfig({ ...minimal, githubApps }).githubApps).toEqual(githubApps);
		expect(resolveConfig(minimal).githubApps).toBeUndefined();
	});

	it.each([
		["a list that is not a list", {}, /githubApps. must be a list/],
		["an entry that is not an object", [null], /githubApps\[0\]\.name/],
		["an empty name", [{ name: " ", manifest: "m", environment: "e" }], /githubApps\[0\]\.name/],
		["no manifest", [{ name: "n", environment: "e" }], /githubApps\[0\]\.manifest/],
		["no environment", [{ name: "n", manifest: "m", environment: "" }], /githubApps\[0\]. needs the name/],
		["an empty app", [{ name: "n", manifest: "m", environment: "e", app: " " }], /githubApps\[0\]\.app/],
		["an empty label", [{ name: "n", manifest: "m", environment: "e", label: "" }], /githubApps\[0\]\.label/],
	])("rejects githubApps with %s", (_label, githubApps, message) => {
		expect(() => resolveConfig({ ...minimal, githubApps: githubApps as never })).toThrow(message);
	});

	it("accepts a layer in place of an environment on githubApps, dev, repo.secrets.sync and the vault options", () => {
		const config = resolveConfig({
			...minimal,
			providers: { ...minimal.providers, vault: ["1password", { layer: "prod" }] },
			githubApps: [{ name: "Sentinel", manifest: "m.json", layer: "prod" }],
			dev: { layer: "dev" },
			repo: { secrets: { sync: [{ layer: "ci" }] } },
		});
		expect(config.githubApps?.[0]?.layer).toBe("prod");
		expect(config.dev?.layer).toBe("dev");
		expect(config.repo?.secrets?.sync?.[0]?.layer).toBe("ci");
	});

	it.each([
		[
			"githubApps",
			{ githubApps: [{ name: "n", manifest: "m", layer: "ci", environment: "E" }] },
			/githubApps\[0\]. sets both/,
		],
		[
			"githubApps with a bad layer",
			{ githubApps: [{ name: "n", manifest: "m", layer: "x" }] },
			/githubApps\[0\].*"prod"/,
		],
		["dev", { dev: { layer: "dev", environment: "E" } }, /`dev` sets both/],
		[
			"repo.secrets.sync",
			{ repo: { secrets: { sync: [{ layer: "ci", environment: "E" }] } } },
			/repo\.secrets\.sync. entry sets both/,
		],
		[
			"repo.secrets.sync with neither",
			{ repo: { secrets: { sync: [{ keys: ["A"] }] } } },
			/repo\.secrets\.sync. entry needs/,
		],
		[
			"the vault options",
			{ providers: { ...minimal.providers, vault: ["1password", { layer: "prod", environment: "E" }] } },
			/vault. provider's options sets both/,
		],
	])("rejects a layer and an environment together on %s", (_label, extra, message) => {
		expect(() => resolveConfig({ ...minimal, ...extra } as never)).toThrow(message);
	});

	it("rejects a malformed repo.secrets.grant at load, and keeps a good one (#3096)", () => {
		const grant = [{ org: "acme", keys: ["HOLOCRON_FERN_TOKEN"] }];
		expect(() =>
			resolveConfig({ ...minimal, repo: { secrets: { grant: [{ org: "acme", keys: [] }] } } } as never)
		).toThrow(/repo\.secrets\.grant\[0\]. needs `keys`/);
		expect(resolveConfig({ ...minimal, repo: { secrets: { grant } } } as never).repo?.secrets?.grant).toEqual(
			grant
		);
	});

	it("passes the ideas block through, and leaves it unset by default", () => {
		const ideas = { dir: "~/vault", states: { file: "queued" } };
		expect(resolveConfig({ ...minimal, ideas }).ideas).toEqual(ideas);
		expect(resolveConfig({ ...minimal, ideas: { dir: "/v" } }).ideas).toEqual({ dir: "/v" });
		expect(resolveConfig(minimal).ideas).toBeUndefined();
		expect(resolveConfig({ ...minimal, ideas: { states: { file: "queued" } } }).ideas).toEqual({
			states: { file: "queued" },
		});
		expect(resolveConfig({ ...minimal, ideas: {} }).ideas).toEqual({});
	});

	it.each([
		["a value that is not an object", "~/vault", /`ideas` must be an object/],
		["a list", [], /`ideas` must be an object/],
		["an empty dir", { dir: " " }, /ideas\.dir/],
		["a non-string dir", { dir: 3 }, /ideas\.dir/],
		["states that are not an object", { dir: "/v", states: "x" }, /ideas\.states. must be an object/],
		["an empty filing state", { dir: "/v", states: { file: "" } }, /ideas\.states\.file/],
	])("rejects ideas with %s", (_label, ideas, message) => {
		expect(() => resolveConfig({ ...minimal, ideas: ideas as never })).toThrow(message);
	});

	it.each([
		["an empty environment", { environment: " " }, /`dev` needs the name/],
		["an empty tunnel name", { tunnel: { name: "", hostname: "a.example.dev" } }, /dev\.tunnel\.name/],
		[
			"a hostname with a scheme",
			{ tunnel: { name: "n", hostname: "https://a.example.dev" } },
			/dev\.tunnel\.hostname/,
		],
		["a hostname with one label", { tunnel: { name: "n", hostname: "localhost" } }, /dev\.tunnel\.hostname/],
		["a hostname that is not a string", { tunnel: { name: "n", hostname: 5 as never } }, /dev\.tunnel\.hostname/],
		["a port of zero", { port: 0 }, /dev\.port/],
		["a port above 65535", { port: 70000 }, /dev\.port/],
		["a port that is not whole", { port: 3000.5 }, /dev\.port/],
		["an empty command", { command: [] }, /dev\.command/],
		["a command with an empty part", { command: ["pnpm", ""] }, /dev\.command/],
		["a serve block with no handler", { serve: { handler: " " } }, /dev\.serve\.handler/],
		["an empty serve export", { serve: { handler: "./h.ts", export: "" } }, /dev\.serve\.export/],
		[
			"serve.required that is not a list of names",
			{ serve: { handler: "./h.ts", required: ["A", ""] } },
			/dev\.serve\.required/,
		],
		[
			"serve.required that is not a list",
			{ serve: { handler: "./h.ts", required: "A" as never } },
			/dev\.serve\.required/,
		],
		[
			"serve.logging with no token variable",
			{ serve: { handler: "./h.ts", logging: { tokenVar: "", datasetVar: "D" } } },
			/dev\.serve\.logging/,
		],
		[
			"serve.logging with no dataset variable",
			{ serve: { handler: "./h.ts", logging: { tokenVar: "T", datasetVar: "" } } },
			/dev\.serve\.logging/,
		],
	])("rejects a dev block with %s", (_label, dev, message) => {
		expect(() => resolveConfig({ ...minimal, dev })).toThrow(message);
	});

	it("accepts a credentials provider when the environment is named", () => {
		const resolved = resolveConfig({
			...minimal,
			providers: { ...minimal.providers, credentials: ["1password"] },
			credentials: { environment: "Demo" },
		});
		expect(resolved.providers.credentials).toMatchObject({ cardinality: "many" });
	});

	it("rejects a credentials provider with no environment to read", () => {
		const err = (() => {
			try {
				resolveConfig({ ...minimal, providers: { ...minimal.providers, credentials: ["doppler"] } });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toMatch(/credentials\.environment/);
	});

	it("accepts a credentials provider that names its own environment, with no shared one", () => {
		const resolved = resolveConfig({
			...minimal,
			providers: { ...minimal.providers, credentials: [["1password", { environment: "Demo" }]] },
		});
		const entry = resolved.providers.credentials;
		expect(entry?.cardinality === "many" && credentialsEnvironment(entry.tuples[0]!, resolved)).toBe("Demo");
	});

	it("rejects an empty environment option on a credentials provider", () => {
		const err = (() => {
			try {
				resolveConfig({
					...minimal,
					providers: { ...minimal.providers, credentials: [["1password", { environment: " " }]] },
					credentials: { environment: "Demo" },
				});
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toMatch(/1password.*environment.*empty/);
	});

	it("names the provider that has no environment to read", () => {
		const err = (() => {
			try {
				resolveConfig({ ...minimal, providers: { ...minimal.providers, credentials: ["doppler"] } });
			} catch (e) {
				return e;
			}
		})();
		expect((err as Error).message).toMatch(/`doppler` credentials provider has no environment/);
	});

	it("rejects an empty credentials environment", () => {
		const err = (() => {
			try {
				resolveConfig({ ...minimal, credentials: { environment: "  " } });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toMatch(/empty/);
	});

	it("rejects a docsCoverage value that is not off, warn or required", () => {
		const err = (() => {
			try {
				resolveConfig({ ...minimal, repoValidation: { docsCoverage: "strict" as never } });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(
			/repoValidation\.docsCoverage.*"off", "warn", "required".*"strict"/
		);
	});
});

describe("credentialsEnvironment", () => {
	const tuple = (options: Record<string, unknown>) => ({ provider: "1password", packageName: "p", options });

	it("is the provider's own environment option when it has one", () => {
		expect(credentialsEnvironment(tuple({ environment: "Own" }), { credentials: { environment: "Shared" } })).toBe(
			"Own"
		);
	});

	it("is the shared environment otherwise, or when the option is empty", () => {
		expect(credentialsEnvironment(tuple({}), { credentials: { environment: "Shared" } })).toBe("Shared");
		expect(credentialsEnvironment(tuple({ environment: " " }), { credentials: { environment: "Shared" } })).toBe(
			"Shared"
		);
	});

	it("is undefined when neither is set", () => {
		expect(credentialsEnvironment(tuple({}), {})).toBeUndefined();
	});
});
