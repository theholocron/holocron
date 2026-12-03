import type { CheckRow } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { PluginToken } from "../../auth/index.js";
import type { SetupStepResult } from "../../setup/run-step/index.js";
import { runNewInstance } from "./run-new-instance.js";
import type {
	EnvironmentRead,
	InstanceAppOutcome,
	InstanceEntry,
	InstanceOutcome,
	InstanceSetup,
	NewInstanceDeps,
} from "./run-new-instance.type.js";

const PREVIEW = "o/r - preview";
const PROD = "o/r - prod";
const APP_NAMES = ["SENTINEL_GITHUB_APP_ID", "SENTINEL_GITHUB_APP_PRIVATE_KEY", "SENTINEL_WEBHOOK_SECRET"];
const BOT: PluginToken = {
	envName: "HOLOCRON_DISCORD_BOT_TOKEN",
	keyringKey: "discord",
	page: "https://discord.com/developers/applications",
	expect: { permissions: { prod: { "Manage Channels": "required", Administrator: "absent" } } },
};
// Values that must never appear in a row, a printed line or the result.
const SECRETS = ["gen-CRON_SECRET", "acme-org", "pem-key", "app-id-1"];

function setup(overrides: Partial<InstanceSetup> = {}): InstanceSetup {
	return {
		app: "sentinel",
		target: "preview",
		layer: "preview",
		project: "sentinel-preview",
		domain: "sentinel-preview.example.dev",
		environment: PREVIEW,
		copyEnvironment: PROD,
		declaration: {
			generate: ["CRON_SECRET"],
			values: { SENTINEL_DEFAULT_BRANCH: "alpha" },
			copy: ["HOLOCRON_AXIOM_ORG"],
		},
		filter: { prefixes: ["SENTINEL_"], keys: ["CRON_SECRET", "HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN"] },
		appNames: APP_NAMES,
		appInstance: "Sentinel - preview",
		tokens: [BOT],
		...overrides,
	};
}

/** An Environment that holds these names with a value (or blank for the ones listed in `blank`). */
function holding(names: string[], blank: string[] = []): EnvironmentRead {
	const entries: Record<string, { blank: boolean; concealed: boolean }> = {};
	for (const name of names) entries[name] = { blank: false, concealed: false };
	for (const name of blank) entries[name] = { blank: true, concealed: false };
	return { status: "ok", entries };
}

const EVERYTHING = [
	"CRON_SECRET",
	"SENTINEL_DEFAULT_BRANCH",
	"HOLOCRON_AXIOM_ORG",
	...APP_NAMES,
	"HOLOCRON_DISCORD_BOT_TOKEN",
];

const PROD_WITH_ORG: EnvironmentRead = {
	status: "ok",
	entries: { HOLOCRON_AXIOM_ORG: { blank: false, concealed: false, value: "acme-org" } },
};

interface Harness {
	deps: NewInstanceDeps;
	calls: string[];
	handedOff: InstanceEntry[][];
	printed: string[];
}

/**
 * Fake deps. `own` is what the instance's Environment holds on each read (the last one repeats), `prod` what the copy
 * Environment gives. Every effect succeeds unless overridden.
 */
function harness(
	options: {
		setup?: InstanceSetup | (() => Promise<InstanceSetup>);
		own?: EnvironmentRead[];
		prod?: EnvironmentRead;
		confirm?: boolean;
		project?: Awaited<ReturnType<NewInstanceDeps["ensureProject"]>>;
		app?: InstanceAppOutcome;
		handOff?: InstanceOutcome;
		sync?: InstanceOutcome;
		deploy?: InstanceOutcome;
		readBack?: Awaited<ReturnType<NewInstanceDeps["readBack"]>>;
	} = {}
): Harness {
	const calls: string[] = [];
	const handedOff: InstanceEntry[][] = [];
	const own = [...(options.own ?? [holding([])])];
	const deps: NewInstanceDeps = {
		load: vi.fn(async () => {
			calls.push("load");
			const given = options.setup ?? setup();
			return typeof given === "function" ? given() : given;
		}),
		readEnvironment: vi.fn(async (environment: string) => {
			calls.push(`read ${environment}`);
			if (environment === PROD) return options.prod ?? PROD_WITH_ORG;
			return own.length > 1 ? own.shift()! : own[0]!;
		}),
		confirm: vi.fn(async () => {
			calls.push("confirm");
			return options.confirm ?? true;
		}),
		ensureProject: vi.fn(async (_setup: InstanceSetup, dryRun: boolean): Promise<SetupStepResult[]> => {
			calls.push(`project dryRun=${dryRun}`);
			return (
				options.project ?? [
					{
						capability: "deployment",
						step: "ensureProject sentinel-preview",
						status: dryRun ? "dry-run" : "ok",
					},
				]
			);
		}),
		generate: vi.fn((name: string) => `gen-${name}`),
		createApp: vi.fn(
			async (_setup: InstanceSetup, collect: (entries: InstanceEntry[]) => void): Promise<InstanceAppOutcome> => {
				calls.push("app");
				collect([
					{ name: "SENTINEL_GITHUB_APP_ID", value: "app-id-1" },
					{ name: "SENTINEL_GITHUB_APP_PRIVATE_KEY", value: "pem-key" },
					{ name: "SENTINEL_WEBHOOK_SECRET", value: "hook-secret" },
				]);
				return options.app ?? { status: "ok", installUrl: "https://github.com/apps/x/installations/new" };
			}
		),
		handOff: vi.fn(async (entries: InstanceEntry[]): Promise<InstanceOutcome> => {
			calls.push("handoff");
			handedOff.push(entries);
			return options.handOff ?? { status: "ok" };
		}),
		sync: vi.fn(async (): Promise<InstanceOutcome> => {
			calls.push("sync");
			return options.sync ?? { status: "ok" };
		}),
		deploy: vi.fn(async (): Promise<InstanceOutcome> => {
			calls.push("deploy");
			return options.deploy ?? { status: "ok" };
		}),
		readBack: vi.fn(async (): Promise<CheckRow[]> => {
			calls.push("readBack");
			return (
				options.readBack ?? [
					{ id: "instance:webhook", title: "webhook", status: "ok", detail: "answers 405", problems: [] },
				]
			);
		}),
	};
	return { deps, calls, handedOff, printed: [] };
}

async function run(h: Harness, input: { yes?: boolean; dryRun?: boolean } = {}) {
	const result = await runNewInstance({
		app: "sentinel",
		target: "preview",
		deps: h.deps,
		yes: input.yes ?? true,
		...(input.dryRun === undefined ? {} : { dryRun: input.dryRun }),
		print: (line) => h.printed.push(line),
	});
	return result;
}

function expectNoSecrets(h: Harness, result: unknown) {
	const everything = JSON.stringify(result) + h.printed.join("\n");
	for (const secret of SECRETS) expect(everything).not.toContain(secret);
}

describe("runNewInstance: a first run", () => {
	it("makes the project, the App and one import file, then waits for the token only a person makes", async () => {
		const h = harness({
			own: [
				holding([]),
				holding(
					EVERYTHING.filter((name) => name !== "HOLOCRON_DISCORD_BOT_TOKEN"),
					["HOLOCRON_DISCORD_BOT_TOKEN"]
				),
			],
		});
		const result = await run(h, { yes: false });

		expect(h.calls).toEqual([
			"load",
			`read ${PREVIEW}`,
			`read ${PROD}`,
			"confirm",
			"project dryRun=false",
			"app",
			"handoff",
			`read ${PREVIEW}`,
		]);
		// One file: what the CLI has (made up, constant, copied), the App's credentials, and an empty slot for the token.
		expect(h.handedOff).toHaveLength(1);
		expect(h.handedOff[0]!.map((entry) => entry.name)).toEqual([
			"CRON_SECRET",
			"SENTINEL_DEFAULT_BRANCH",
			"HOLOCRON_AXIOM_ORG",
			...APP_NAMES,
			"HOLOCRON_DISCORD_BOT_TOKEN",
		]);
		expect(h.handedOff[0]!.find((entry) => entry.name === "CRON_SECRET")?.value).toBe("gen-CRON_SECRET");
		expect(h.handedOff[0]!.find((entry) => entry.name === "SENTINEL_DEFAULT_BRANCH")?.value).toBe("alpha");
		expect(h.handedOff[0]!.find((entry) => entry.name === "HOLOCRON_AXIOM_ORG")?.value).toBe("acme-org");
		expect(h.handedOff[0]!.find((entry) => entry.name === "HOLOCRON_DISCORD_BOT_TOKEN")?.value).toBe("");

		expect(result.status).toBe("waiting");
		expect(result.left).toEqual(["the tokens", "sync", "deploy", "the read-backs", "the App's installation"]);
		expect(result.tokens).toEqual([
			{
				name: "HOLOCRON_DISCORD_BOT_TOKEN",
				declared: true,
				page: "https://discord.com/developers/applications",
				required: ["Manage Channels"],
				absent: ["Administrator"],
				from: "prod",
			},
		]);
		const tokenRow = result.rows.find((row) => row.id === "instance:tokens")!;
		expect(tokenRow.status).toBe("fail");
		expect(tokenRow.problems).toEqual([
			"HOLOCRON_DISCORD_BOT_TOKEN: make it at https://discord.com/developers/applications; it needs Manage Channels; it must not have Administrator (the prod layer's rules)",
		]);
		expect(h.printed.at(-1)).toBe("still to do: the tokens, sync, deploy, the read-backs, the App's installation");
		expectNoSecrets(h, result);
	});

	it("asks once, naming what it will do, and writes nothing when the answer is no", async () => {
		const h = harness({ confirm: false });
		const result = await run(h, { yes: false });
		expect(h.calls).toEqual(["load", `read ${PREVIEW}`, `read ${PROD}`, "confirm"]);
		expect(h.deps.confirm).toHaveBeenCalledWith([
			"make the project sentinel-preview and its domain sentinel-preview.example.dev",
			"hand 7 names to o/r - preview for import: CRON_SECRET, SENTINEL_DEFAULT_BRANCH, HOLOCRON_AXIOM_ORG, SENTINEL_GITHUB_APP_ID, SENTINEL_GITHUB_APP_PRIVATE_KEY, SENTINEL_WEBHOOK_SECRET, HOLOCRON_DISCORD_BOT_TOKEN",
			"make the GitHub App from its manifest (you press Create GitHub App once)",
		]);
		expect(result.status).toBe("cancelled");
		expect(result.left[0]).toBe("project and domain");
		expect(result.rows.at(-1)).toMatchObject({ id: "instance:confirm", status: "skip" });
	});

	it("still asks before the project step when there is nothing to hand off, and says so", async () => {
		const { domain: _domain, ...withoutDomain } = setup();
		const h = harness({ own: [holding(EVERYTHING)], setup: withoutDomain });
		await run(h, { yes: false });
		expect(h.deps.confirm).toHaveBeenCalledWith([
			"make the project sentinel-preview",
			"hand 0 names to o/r - preview for import: (none)",
			"keep the GitHub App as it is",
		]);
	});

	it("does not ask with yes", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		await run(h, { yes: true });
		expect(h.deps.confirm).not.toHaveBeenCalled();
	});
});

describe("runNewInstance: a run that resumes", () => {
	it("writes nothing it already has, so a generated secret is never rotated, and runs sync, deploy and the read-backs", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		const result = await run(h);
		expect(h.calls).toEqual(["load", `read ${PREVIEW}`, "project dryRun=false", "sync", "deploy", "readBack"]);
		expect(h.deps.generate).not.toHaveBeenCalled();
		expect(h.deps.createApp).not.toHaveBeenCalled();
		expect(h.deps.handOff).not.toHaveBeenCalled();
		expect(result.status).toBe("ok");
		expect(result.rows.find((row) => row.id === "instance:app")?.detail).toBe(
			"the Environment already holds its credentials"
		);
		expect(result.rows.find((row) => row.id === "instance:import")?.detail).toBe(
			"the Environment already holds every name"
		);
		expect(result.rows.find((row) => row.id === "instance:tokens")?.detail).toBe("no token is missing");
		expect(result.left).toEqual(["the App's installation"]);
	});

	it("is a failing read-back when one of its rows fails, and says what is left", async () => {
		const h = harness({
			own: [holding(EVERYTHING)],
			readBack: [
				{
					id: "instance:webhook",
					title: "webhook",
					status: "fail",
					detail: "answers 404, not 405",
					problems: [],
				},
			],
		});
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.left).toEqual(["the read-backs", "the App's installation"]);
	});

	it("fills only the names missing, and leaves a token a person already started alone", async () => {
		const own = EVERYTHING.filter((name) => name !== "CRON_SECRET" && name !== "HOLOCRON_DISCORD_BOT_TOKEN");
		const h = harness({
			own: [
				holding(own, ["HOLOCRON_DISCORD_BOT_TOKEN"]),
				holding([...own, "CRON_SECRET"], ["HOLOCRON_DISCORD_BOT_TOKEN"]),
			],
		});
		const result = await run(h);
		// The blank token already exists in the Environment, so it gets no new slot; only the missing secret is handed off.
		expect(h.handedOff[0]).toEqual([{ name: "CRON_SECRET", value: "gen-CRON_SECRET" }]);
		expect(result.status).toBe("waiting");
		expect(h.deps.createApp).not.toHaveBeenCalled();
		expectNoSecrets(h, result);
	});

	it("goes on to sync and deploy once the person's token is there, and installs from the link the App printed", async () => {
		const names = EVERYTHING.filter((name) => name !== "SENTINEL_WEBHOOK_SECRET");
		const h = harness({ own: [holding(names), holding(EVERYTHING)] });
		const result = await run(h);
		expect(h.deps.createApp).toHaveBeenCalledOnce();
		expect(result.status).toBe("ok");
		expect(result.installUrl).toBe("https://github.com/apps/x/installations/new");
		expect(result.rows.at(-1)).toMatchObject({
			id: "instance:install",
			status: "ok",
			detail: "install it on the repositories it should see: https://github.com/apps/x/installations/new",
		});
		expectNoSecrets(h, result);
	});

	it("says where to install the App when no link is known", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		const result = await run(h);
		expect(result.rows.at(-1)).toMatchObject({ id: "instance:install", status: "skip" });
		expect(result.installUrl).toBeUndefined();
	});

	it("takes the link from the setup when the App is already made", async () => {
		const h = harness({
			own: [holding(EVERYTHING)],
			setup: setup({ installUrl: "https://github.com/apps/y/installations/new" }),
		});
		const result = await run(h);
		expect(result.installUrl).toBe("https://github.com/apps/y/installations/new");
	});

	it("makes no App step and ends ok when the layer declares no GitHub App", async () => {
		const h = harness({
			own: [
				holding(["CRON_SECRET", "SENTINEL_DEFAULT_BRANCH", "HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN"]),
			],
			setup: setup({ appNames: [] }),
		});
		const result = await run(h);
		expect(result.status).toBe("ok");
		expect(result.left).toEqual([]);
		expect(result.rows.find((row) => row.id === "instance:app")).toMatchObject({ status: "skip" });
		expect(result.rows.some((row) => row.id === "instance:install")).toBe(false);
	});

	it("does not read prod when no name needs a copy", async () => {
		const h = harness({
			own: [holding(EVERYTHING)],
			setup: setup({ declaration: { generate: ["CRON_SECRET"], values: {}, copy: [] } }),
		});
		await run(h);
		expect(h.calls).not.toContain(`read ${PROD}`);
	});
});

describe("runNewInstance: a copy that is not there", () => {
	it("hands the slot to the person when prod conceals the value, and says why, never reading it", async () => {
		const h = harness({
			own: [holding([]), holding(EVERYTHING, ["HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN"])],
			prod: {
				status: "ok",
				entries: { HOLOCRON_AXIOM_ORG: { blank: false, concealed: true, value: "acme-org" } },
			},
		});
		const result = await run(h);
		expect(h.handedOff[0]!.find((entry) => entry.name === "HOLOCRON_AXIOM_ORG")).toEqual({
			name: "HOLOCRON_AXIOM_ORG",
			value: "",
		});
		const copyRow = result.rows.find((row) => row.id === "instance:copy:HOLOCRON_AXIOM_ORG")!;
		expect(copyRow.status).toBe("skip");
		expect(copyRow.detail).toBe(
			"HOLOCRON_AXIOM_ORG is concealed in o/r - prod, and a concealed value is never copied; it is yours to set"
		);
		expect(result.status).toBe("waiting");
		expect(result.tokens.map((token) => token.name)).toEqual(["HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN"]);
		expect(result.tokens[0]).toEqual({ name: "HOLOCRON_AXIOM_ORG", declared: false, required: [], absent: [] });
		expectNoSecrets(h, result);
	});

	it.each([
		["the prod Environment does not exist", { status: "missing" } as EnvironmentRead, "o/r - prod does not exist"],
		[
			"the prod Environment cannot be read",
			{ status: "unreadable", reason: "no token" } as EnvironmentRead,
			"o/r - prod could not be read: no token",
		],
		[
			"prod does not hold the name",
			{ status: "ok", entries: {} } as EnvironmentRead,
			"o/r - prod holds no HOLOCRON_AXIOM_ORG",
		],
		[
			"prod holds it blank",
			{ status: "ok", entries: { HOLOCRON_AXIOM_ORG: { blank: true, concealed: false } } } as EnvironmentRead,
			"HOLOCRON_AXIOM_ORG is blank in o/r - prod",
		],
	])("turns the name into the person's when %s", async (_why, prod, detail) => {
		const h = harness({ prod });
		const result = await run(h, { dryRun: true });
		expect(result.rows.find((row) => row.id === "instance:copy:HOLOCRON_AXIOM_ORG")?.detail).toBe(
			`${detail}; it is yours to set`
		);
	});
});

describe("runNewInstance: a dry run", () => {
	it("reads and reports, and writes, asks and generates nothing", async () => {
		const h = harness();
		const result = await run(h, { yes: false, dryRun: true });
		expect(h.calls).toEqual(["load", `read ${PREVIEW}`, `read ${PROD}`, "project dryRun=true"]);
		expect(h.deps.generate).not.toHaveBeenCalled();
		expect(result.status).toBe("ok");
		const byId = Object.fromEntries(result.rows.map((row) => [row.id, row]));
		expect(byId["instance:app"]).toMatchObject({
			status: "skip",
			detail: `would make the App; its credentials: ${APP_NAMES.join(", ")}`,
		});
		expect(byId["instance:import"]!.detail).toBe(
			"would hand off 7 names: CRON_SECRET, SENTINEL_DEFAULT_BRANCH, HOLOCRON_AXIOM_ORG, SENTINEL_GITHUB_APP_ID, SENTINEL_GITHUB_APP_PRIVATE_KEY, SENTINEL_WEBHOOK_SECRET, HOLOCRON_DISCORD_BOT_TOKEN"
		);
		expect(byId["instance:tokens"]).toMatchObject({ status: "skip" });
		expect(byId["instance:sync"]).toMatchObject({ status: "skip", detail: "would run" });
		expect(byId["instance:deploy"]).toMatchObject({ status: "skip", detail: "would run" });
		expect(byId["instance:read-back"]).toMatchObject({ status: "skip" });
		// It still tells the person which token to make, so the run can be prepared for.
		expect(result.tokens.map((token) => token.name)).toEqual(["HOLOCRON_DISCORD_BOT_TOKEN"]);
	});

	it("says nothing would be handed off when the Environment holds everything", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		const result = await run(h, { dryRun: true });
		expect(result.rows.find((row) => row.id === "instance:import")).toMatchObject({ status: "ok" });
		expect(result.rows.find((row) => row.id === "instance:tokens")?.detail).toBe("no token is missing");
	});

	it("does not take the confirmation path even without yes", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		await run(h, { yes: false, dryRun: true });
		expect(h.deps.confirm).not.toHaveBeenCalled();
	});
});

describe("runNewInstance: each step stops the chain and says what is left", () => {
	it("stops at a plan that cannot be made, with the reason", async () => {
		const h = harness({
			setup: async () => {
				throw new Error("sentinel: no preview instance");
			},
		});
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.rows).toEqual([
			expect.objectContaining({ id: "instance:plan", status: "fail", detail: "sentinel: no preview instance" }),
		]);
		expect(result.left[0]).toBe("the plan");
		expect(h.calls).toEqual(["load"]);
	});

	it("stops at a declaration the deploy filter would not send", async () => {
		const h = harness({
			setup: setup({ declaration: { generate: [], values: { NOT_SENT: "1" }, copy: [] } }),
		});
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.rows[0]!.detail).toContain("NOT_SENT is sourced (value)");
	});

	it("stops when the instance's Environment does not exist, telling the person to make it", async () => {
		const h = harness({ own: [{ status: "missing" }] });
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.rows.at(-1)!.detail).toBe(
			"o/r - preview does not exist: make it in the 1Password app (Developer, View Environments), then run this again"
		);
		expect(result.left[0]).toBe("the Environment");
		expect(h.deps.ensureProject).not.toHaveBeenCalled();
	});

	it("stops when the instance's Environment cannot be read", async () => {
		const h = harness({ own: [{ status: "unreadable", reason: "no vault token" }] });
		const result = await run(h);
		expect(result.rows.at(-1)!.detail).toBe("o/r - preview could not be read: no vault token");
	});

	it("stops when the project step does not work, before the App", async () => {
		const h = harness({
			project: [
				{
					capability: "deployment",
					step: "ensureProject sentinel-preview",
					status: "fail",
					message: "403 on the team",
				},
				{ capability: "deployment", step: "ensureCustomDomain d", status: "skip" },
			],
		});
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.left[0]).toBe("project and domain");
		expect(result.rows.map((row) => [row.title, row.status, row.detail])).toContainEqual([
			"ensureProject sentinel-preview",
			"fail",
			"403 on the team",
		]);
		expect(h.deps.createApp).not.toHaveBeenCalled();
	});

	it.each([
		["with its reason", "the App was refused", "the App was refused"],
		["without one", undefined, "the App was not made"],
	])("stops when the App is not made, %s, before anything is handed off", async (_label, message, detail) => {
		const h = harness({ app: { status: "fail", ...(message ? { message } : {}) } });
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.rows.find((row) => row.id === "instance:app")).toMatchObject({ status: "fail", detail });
		expect(result.left[0]).toBe("the GitHub App");
		expect(h.deps.handOff).not.toHaveBeenCalled();
	});

	it.each([
		["with its reason", "a file is already there", "a file is already there"],
		["without one", undefined, "the import file was not handed off"],
	])("stops when the import file is not handed off, %s", async (_label, message, detail) => {
		const h = harness({ handOff: { status: "fail", ...(message ? { message } : {}) } });
		const result = await run(h);
		expect(result.rows.find((row) => row.id === "instance:import")).toMatchObject({ status: "fail", detail });
		expect(result.left[0]).toBe("the import");
		expect(h.deps.sync).not.toHaveBeenCalled();
	});

	it.each([
		["is missing", { status: "missing" } as EnvironmentRead, "o/r - preview could not be read after the import"],
		[
			"cannot be read",
			{ status: "unreadable", reason: "locked" } as EnvironmentRead,
			"o/r - preview could not be read after the import: locked",
		],
	])("stops when the Environment %s after the import", async (_label, after, detail) => {
		const h = harness({ own: [holding([]), after] });
		const result = await run(h);
		expect(result.rows.find((row) => row.id === "instance:import")).toMatchObject({ status: "fail", detail });
		expect(result.left[0]).toBe("the import");
	});

	it("stops when a name that was handed off is not in the Environment afterwards, naming it", async () => {
		const h = harness({ own: [holding([]), holding(EVERYTHING.filter((name) => name !== "CRON_SECRET"))] });
		const result = await run(h);
		expect(result.rows.find((row) => row.id === "instance:import")?.detail).toBe(
			"the import did not land: CRON_SECRET still missing from o/r - preview"
		);
		expect(result.left[0]).toBe("the import");
	});

	it.each([
		[
			"sync",
			{ status: "fail", message: "401 from Vercel" } as InstanceOutcome,
			"401 from Vercel",
			["sync", "deploy", "the read-backs", "the App's installation"],
		],
		[
			"deploy",
			{ status: "fail" } as InstanceOutcome,
			"did not work",
			["deploy", "the read-backs", "the App's installation"],
		],
	])("stops when %s does not work", async (step, outcome, detail, left) => {
		const h = harness({ own: [holding(EVERYTHING)], [step]: outcome });
		const result = await run(h);
		expect(result.status).toBe("fail");
		expect(result.rows.find((row) => row.id === `instance:${step}`)).toMatchObject({ status: "fail", detail });
		expect(result.left).toEqual(left);
		expect(h.deps.readBack).not.toHaveBeenCalled();
	});

	it("reports a step that worked with no message as done", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		const result = await run(h);
		expect(result.rows.find((row) => row.id === "instance:sync")).toMatchObject({ status: "ok", detail: "done" });
	});

	it("keeps a message a step gave", async () => {
		const h = harness({ own: [holding(EVERYTHING)], deploy: { status: "ok", message: "ready at a URL" } });
		const result = await run(h);
		expect(result.rows.find((row) => row.id === "instance:deploy")?.detail).toBe("ready at a URL");
	});
});

describe("runNewInstance: printing", () => {
	it("prints to the console when given no printer", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		const h = harness({ own: [holding(EVERYTHING)] });
		await runNewInstance({ app: "sentinel", target: "preview", deps: h.deps, yes: true });
		expect(log).toHaveBeenCalled();
		log.mockRestore();
	});

	it("asks by default: yes and dryRun are both off when left out", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		await runNewInstance({
			app: "sentinel",
			target: "preview",
			deps: h.deps,
			print: (line) => h.printed.push(line),
		});
		expect(h.deps.confirm).toHaveBeenCalledOnce();
		expect(h.deps.ensureProject).toHaveBeenCalledWith(expect.anything(), false);
	});

	it("passes the app and target to the config read", async () => {
		const h = harness({ own: [holding(EVERYTHING)] });
		await run(h);
		expect(h.deps.load).toHaveBeenCalledWith("sentinel", "preview");
	});
});
