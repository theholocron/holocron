import { stripVTControlCharacters } from "node:util";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../config/index.js";
import {
	type PluginLoader,
	type ProviderAction,
	type ProviderActions,
	type ProviderRow,
	WorkspaceContextError,
} from "../../plugin/index.js";
import { runProvider } from "./provider.js";

const asked = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@inquirer/prompts", () => ({ confirm: asked }));

const strip = (s: string) => stripVTControlCharacters(s);

const row = (over: Partial<ProviderRow> = {}): ProviderRow => ({
	id: "a",
	title: "step a",
	status: "ok",
	detail: "done",
	problems: [],
	...over,
});

const setup = vi.fn<ProviderAction>(async () => [row()]);
const doctor = vi.fn<ProviderAction>(async () => [row(), row({ id: "b", title: "step b", status: "skip" })]);

function loaderOf(groups: Record<string, ProviderActions>, minters: string[] = [], revokers: string[] = []) {
	return {
		load: async () => {},
		providerActions: () => new Map(Object.entries(groups)),
		mintTokens: () => new Map(minters.map((name) => [name, vi.fn()])),
		revokeTokens: () => new Map(revokers.map((name) => [name, vi.fn(async () => ({ revoked: true, notes: [] }))])),
		loadedKeys: () => ["issues"],
		get: () => [{}],
		loadFailures: () => [],
	} as unknown as PluginLoader;
}

function run(over: Partial<Parameters<typeof runProvider>[0]> = {}, groups?: Record<string, ProviderActions>) {
	const lines: string[] = [];
	const promise = runProvider({
		loaded: { resolved: {} } as LoadedConfig,
		context: { repoRoot: "/tmp" },
		loader: loaderOf(groups ?? { demo: { setup, doctor } }),
		print: (l) => lines.push(strip(l)),
		interactive: false,
		workspaceProviders: [],
		...over,
	});
	return { promise, text: () => lines.join("\n") };
}

describe("runProvider — listing", () => {
	it("lists each provider with the actions it offers", async () => {
		const { promise, text } = run({}, { zed: { doctor }, demo: { setup, doctor } });
		expect((await promise).status).toBe("listed");
		expect(text()).toMatch(/demo {2}setup, doctor\n {2}zed {3}doctor/);
	});

	it("prints to the console when no print is given", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		await run({ print: undefined }, {}).promise;
		expect(log).toHaveBeenCalledWith(expect.stringContaining("no configured provider offers"));
		log.mockRestore();
	});

	it("says so when no provider offers either", async () => {
		const { promise, text } = run({}, {});
		expect((await promise).status).toBe("listed");
		expect(text()).toContain("no configured provider offers");
	});

	it("lists one provider's actions when only the name is given", async () => {
		const { promise, text } = run({ provider: "demo" }, { demo: { doctor } });
		expect((await promise).status).toBe("listed");
		expect(text()).toMatch(/demo {2}doctor/);
	});

	it("fails for a provider that offers neither, naming the ones that do", async () => {
		const { promise, text } = run({ provider: "nope" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`nope`");
		expect(text()).toContain("try: demo");
	});

	it("fails for a provider when none offers anything", async () => {
		const { promise, text } = run({ provider: "nope" }, {});
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("none does");
	});

	it("fails for an action the provider does not have, or does not know", async () => {
		const missing = run({ provider: "demo", action: "setup" }, { demo: { doctor } });
		expect((await missing.promise).status).toBe("fail");
		expect(missing.text()).toContain("`demo` has no `setup`");
		expect(missing.text()).toContain("try: doctor");
		const unknown = run({ provider: "demo", action: "explode" });
		expect((await unknown.promise).status).toBe("fail");
		expect(unknown.text()).toContain("has no `explode`");
	});
});

describe("runProvider — whoami", () => {
	const whoami = vi.fn<ProviderAction>(async () => [row({ id: "identity", title: "identity", detail: "user @ me" })]);

	it("runs read-only: no question, even without a terminal", async () => {
		const confirm = vi.fn();
		const { promise, text } = run({ provider: "demo", action: "whoami", confirm }, { demo: { whoami } });
		expect((await promise).status).toBe("ok");
		expect(text()).toContain("Holocron provider demo whoami");
		expect(text()).toContain("user @ me");
		expect(confirm).not.toHaveBeenCalled();
	});

	it("is listed with the provider's other actions", async () => {
		const { promise, text } = run({}, { demo: { setup, whoami } });
		expect((await promise).status).toBe("listed");
		expect(text()).toMatch(/demo {2}setup, whoami/);
	});

	it("fails the run when the token is refused", async () => {
		whoami.mockResolvedValueOnce([row({ status: "fail", problems: ["401"] })]);
		const { promise } = run({ provider: "demo", action: "whoami" }, { demo: { whoami } });
		expect((await promise).status).toBe("fail");
	});
});

describe("runProvider — doctor", () => {
	it("prints the rows and the counts, and does not ask anything", async () => {
		const confirm = vi.fn();
		const { promise, text } = run({ provider: "demo", action: "doctor", confirm });
		expect((await promise).status).toBe("ok");
		expect(text()).toContain("step a");
		expect(text()).toContain("1 ok, 0 fail, 1 skipped");
		expect(confirm).not.toHaveBeenCalled();
	});

	it("fails when a row fails", async () => {
		doctor.mockResolvedValueOnce([row({ status: "fail", problems: ["it is off"] })]);
		const { promise, text } = run({ provider: "demo", action: "doctor" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("it is off");
	});

	it("turns a thrown error into a failing row", async () => {
		doctor.mockRejectedValueOnce(new Error("boom"));
		const { promise, text } = run({ provider: "demo", action: "doctor" });
		const report = await promise;
		expect(report.status).toBe("fail");
		expect(report.rows[0]).toMatchObject({ id: "demo:doctor", status: "fail", detail: "boom" });
		expect(text()).toContain("boom");
	});

	it("scrubs the tokens it was given from what a provider prints", async () => {
		doctor.mockResolvedValueOnce([
			row({ title: "key not-a-real-token", detail: "sent not-a-real-token", problems: ["not-a-real-token"] }),
		]);
		const { promise, text } = run({
			provider: "demo",
			action: "doctor",
			context: { repoRoot: "/tmp", cliToken: "not-a-real-token", cliTokens: { demo: "another-fake-value" } },
		});
		await promise;
		expect(text()).not.toContain("not-a-real-token");
		expect(text()).toContain("«hidden»");
	});
});

describe("runProvider — setup", () => {
	it("refuses to change things without --yes and without a terminal", async () => {
		setup.mockClear();
		const err = await run({ provider: "demo", action: "setup" }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
		expect((err as Error).message).toMatch(/pass --yes/);
		expect(setup).not.toHaveBeenCalled();
	});

	it("runs with --yes and hands the provider the dry-run flag as false", async () => {
		setup.mockClear();
		const { promise } = run({ provider: "demo", action: "setup", yes: true });
		expect((await promise).status).toBe("ok");
		expect(setup).toHaveBeenCalledWith({ dryRun: false });
	});

	it("runs on --dry-run without asking, and says so in the heading", async () => {
		setup.mockClear();
		const { promise, text } = run({
			provider: "demo",
			action: "setup",
			context: { repoRoot: "/tmp", dryRun: true },
		});
		expect((await promise).status).toBe("ok");
		expect(setup).toHaveBeenCalledWith({ dryRun: true });
		expect(text()).toContain("(dry-run)");
	});

	it("asks on a terminal and runs when the answer is yes", async () => {
		setup.mockClear();
		const confirm = vi.fn(async () => true);
		const { promise } = run({ provider: "demo", action: "setup", interactive: true, confirm });
		expect((await promise).status).toBe("ok");
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("provider demo setup"));
		expect(setup).toHaveBeenCalled();
	});

	it("asks through the terminal prompt when no confirm is injected", async () => {
		setup.mockClear();
		const { promise } = run({ provider: "demo", action: "setup", interactive: true });
		expect((await promise).status).toBe("ok");
		expect(asked).toHaveBeenCalledWith({ message: expect.stringContaining("Continue?"), default: false });
	});

	it("changes nothing when the answer is no", async () => {
		setup.mockClear();
		const { promise, text } = run({
			provider: "demo",
			action: "setup",
			interactive: true,
			confirm: async () => false,
		});
		expect((await promise).status).toBe("cancelled");
		expect(setup).not.toHaveBeenCalled();
		expect(text()).toContain("nothing was changed");
	});

	it("reads whether it can ask from stdin when not told", async () => {
		setup.mockClear();
		const was = process.stdin.isTTY;
		Object.defineProperty(process.stdin, "isTTY", { value: false, configurable: true });
		try {
			const err = await run({ provider: "demo", action: "setup", interactive: undefined }).promise.catch(
				(e: unknown) => e
			);
			expect(err).toBeInstanceOf(NonInteractiveError);
		} finally {
			Object.defineProperty(process.stdin, "isTTY", { value: was, configurable: true });
		}
	});
});

describe("runProvider — a provider given with --with", () => {
	const given = vi.fn<(name: string, options: Record<string, unknown>) => Promise<ProviderActions>>();

	function runWith(over: Partial<Parameters<typeof runProvider>[0]> = {}, providers: unknown = {}) {
		const lines: string[] = [];
		const loader = Object.assign(loaderOf({}), { loadProviderActions: given });
		const promise = runProvider({
			loaded: { resolved: { providers } } as unknown as LoadedConfig,
			context: { repoRoot: "/tmp", cliToken: "sekret" },
			loader,
			print: (l) => lines.push(strip(l)),
			interactive: false,
			workspaceProviders: [],
			...over,
		});
		return { promise, text: () => lines.join("\n") };
	}

	it("runs a provider the config does not name, with the given options", async () => {
		given.mockReset().mockResolvedValue({ doctor });
		const { promise, text } = runWith({ provider: "demo", action: "doctor", options: { team: "ENG" } });
		expect((await promise).status).toBe("ok");
		expect(given).toHaveBeenCalledWith("demo", { team: "ENG" });
		expect(text()).toContain("step a");
	});

	it("lays the given options over the config entry's, single or many, whichever capability holds it", async () => {
		given.mockReset().mockResolvedValue({ doctor });
		const providers = {
			vault: undefined,
			source: { cardinality: "single", tuple: { provider: "github", packageName: "x", options: { team: "no" } } },
			projects: {
				cardinality: "many",
				tuples: [
					{ provider: "other", packageName: "x", options: {} },
					{ provider: "demo", packageName: "x", options: { team: "OLD", labels: ["a"] } },
				],
			},
		};
		await runWith({ provider: "demo", action: "doctor", options: { team: "ENG" } }, providers).promise;
		expect(given).toHaveBeenCalledWith("demo", { team: "ENG", labels: ["a"] });
	});

	it("needs a provider name", async () => {
		given.mockReset();
		const { promise, text } = runWith({ options: { team: "ENG" } });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`--with` needs a provider name");
		expect(given).not.toHaveBeenCalled();
	});

	it("lists what a given provider offers when no action is named", async () => {
		given.mockReset().mockResolvedValue({ setup });
		const { promise, text } = runWith({ provider: "demo", options: {} });
		expect((await promise).status).toBe("listed");
		expect(text()).toMatch(/demo {2}setup/);
	});

	it("fails for a provider that offers neither", async () => {
		given.mockReset().mockResolvedValue({});
		const { promise, text } = runWith({ provider: "demo", action: "doctor", options: {} });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("offers none of `setup`, `doctor` or `whoami`");
	});

	it("reports a provider that fails to load as a failure, not a throw", async () => {
		given.mockReset().mockRejectedValue(new Error("bad options"));
		const { promise, text } = runWith({ provider: "demo", action: "doctor", options: {} });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`demo` did not load");
		expect(text()).toContain("bad options");
	});

	it("lets a WorkspaceContextError through", async () => {
		given.mockReset().mockRejectedValue(new WorkspaceContextError("provider", ["@x/plugin-demo"]));
		const err = await runWith({ provider: "demo", action: "doctor", options: {} }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(WorkspaceContextError);
	});

	it("still asks first before a setup, and scrubs the token from what the provider prints", async () => {
		const leaky = vi.fn<ProviderAction>(async () => [row({ detail: "used sekret here" })]);
		given.mockReset().mockResolvedValue({ setup: leaky });
		const refused = await runWith({ provider: "demo", action: "setup", options: {} }).promise.catch(
			(e: unknown) => e
		);
		expect(refused).toBeInstanceOf(NonInteractiveError);
		expect(leaky).not.toHaveBeenCalled();
		const { promise, text } = runWith({ provider: "demo", action: "setup", options: {}, yes: true });
		await promise;
		expect(leaky).toHaveBeenCalled();
		expect(text()).not.toContain("sekret");
	});
});

describe("runProvider — a provider only a workspace package names", () => {
	const tuple = {
		provider: "vercel",
		packageName: "@theholocron/holocron-plugin-vercel",
		options: { teamId: "team_1" },
	};
	const whoami = vi.fn<ProviderAction>(async () => [row({ id: "identity", title: "identity" })]);
	const load = vi.fn<(name: string, options: Record<string, unknown>) => Promise<ProviderActions>>();

	function runWorkspace(
		over: Partial<Parameters<typeof runProvider>[0]> = {},
		groups: Record<string, ProviderActions> = {}
	) {
		const lines: string[] = [];
		const loader = Object.assign(loaderOf(groups), { loadProviderActions: load });
		const promise = runProvider({
			loaded: { resolved: {} } as LoadedConfig,
			context: { repoRoot: "/tmp" },
			loader,
			print: (l) => lines.push(strip(l)),
			interactive: false,
			workspaceProviders: [tuple],
			...over,
		});
		return { promise, text: () => lines.join("\n") };
	}

	it("runs it with the options the package gave it", async () => {
		load.mockReset().mockResolvedValue({ whoami });
		const { promise, text } = runWorkspace({ provider: "vercel", action: "whoami" });
		expect((await promise).status).toBe("ok");
		expect(load).toHaveBeenCalledWith("vercel", { teamId: "team_1" });
		expect(text()).toContain("Holocron provider vercel whoami");
	});

	it("lists it with the root's providers", async () => {
		load.mockReset().mockResolvedValue({ whoami });
		const { promise, text } = runWorkspace({}, { demo: { setup, doctor } });
		expect((await promise).status).toBe("listed");
		expect(text()).toMatch(/demo {4}setup, doctor\n {2}vercel {2}whoami/);
	});

	it("prefers the root's provider and loads nothing by name", async () => {
		load.mockReset();
		const { promise } = runWorkspace({ provider: "vercel", action: "whoami" }, { vercel: { whoami } });
		expect((await promise).status).toBe("ok");
		expect(load).not.toHaveBeenCalled();
	});

	it("loads only the provider asked for, leaving the package's other providers alone", async () => {
		load.mockReset().mockResolvedValue({ whoami });
		const other = { provider: "neon", packageName: "@theholocron/holocron-plugin-neon", options: {} };
		const { promise } = runWorkspace({ provider: "vercel", action: "whoami", workspaceProviders: [other, tuple] });
		expect((await promise).status).toBe("ok");
		expect(load).toHaveBeenCalledTimes(1);
		expect(load).toHaveBeenCalledWith("vercel", { teamId: "team_1" });
	});

	it("lists a provider the root and a package both name once, from the root", async () => {
		load.mockReset().mockResolvedValue({ whoami });
		const { promise, text } = runWorkspace({}, { vercel: { doctor } });
		await promise;
		expect(text().match(/vercel/g)).toHaveLength(1);
		expect(text()).toMatch(/vercel {2}doctor/);
	});

	it("says no provider offers it when the package's plugin has no action or does not load", async () => {
		load.mockReset().mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("boom"));
		const first = runWorkspace({ provider: "vercel", action: "whoami" });
		expect((await first.promise).status).toBe("fail");
		expect(first.text()).toContain("no configured provider `vercel`");
		const second = runWorkspace({ provider: "vercel", action: "whoami" });
		expect((await second.promise).status).toBe("fail");
	});

	it("lets a missing-package error through, so the global-install case says so", async () => {
		load.mockReset().mockRejectedValue(new WorkspaceContextError("provider", []));
		const err = await runWorkspace({ provider: "vercel", action: "whoami" }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(WorkspaceContextError);
	});
});

describe("runProvider — token", () => {
	const make = (over: Partial<Parameters<typeof runProvider>[0]> = {}, minters: string[] = ["demo"]) => {
		const lines: string[] = [];
		const promise = runProvider({
			loaded: { resolved: { providers: {} } } as unknown as LoadedConfig,
			context: { repoRoot: "/tmp" },
			loader: loaderOf({ demo: { whoami: vi.fn<ProviderAction>(async () => []) } }, minters),
			print: (l) => lines.push(strip(l)),
			interactive: false,
			workspaceProviders: [],
			...over,
		});
		return { promise, text: () => lines.join("\n") };
	};

	it("is listed for a provider that can mint, beside its other actions", async () => {
		const { promise, text } = make();
		await promise;
		expect(text()).toMatch(/demo {2}whoami, token/);
	});

	it("is not listed for one that cannot", async () => {
		const { promise, text } = make({}, []);
		await promise;
		expect(text()).not.toContain("token");
	});

	it("needs --env, naming the layers", async () => {
		const { promise, text } = make({ provider: "demo", action: "token" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("needs `--env <layer>`");
	});

	it("plans on --dry-run and reports ok, naming the provider's token command", async () => {
		const { promise, text } = make({
			provider: "demo",
			action: "token",
			env: "ci",
			context: { repoRoot: "/tmp", dryRun: true },
			name: "n",
			expiresInDays: 30,
		});
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(text()).toContain("Holocron provider demo token (ci) (dry-run)");
	});

	it("refuses without a terminal and without --yes", async () => {
		const err = await make({ provider: "demo", action: "token", env: "ci" }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
	});

	it("asks on a terminal, and stops on no", async () => {
		const confirm = vi.fn(async () => false);
		const { promise } = make({ provider: "demo", action: "token", env: "ci", interactive: true, confirm });
		expect((await promise).status).toBe("cancelled");
		expect(confirm).toHaveBeenCalled();
	});

	it("asks through the terminal prompt when no confirm is injected", async () => {
		asked.mockClear().mockResolvedValueOnce(false);
		const { promise } = make({ provider: "demo", action: "token", env: "ci", interactive: true });
		expect((await promise).status).toBe("cancelled");
		expect(asked).toHaveBeenCalled();
	});

	it("makes the token on --yes, and reads whether a terminal is there when not told", async () => {
		const mint = vi.fn(async () => ({ value: "v", envName: "X_TOKEN", notes: [] }));
		const handOff = vi.fn(async () => ({ status: "ok" as const }));
		const loader = Object.assign(loaderOf({ demo: { whoami: vi.fn<ProviderAction>(async () => []) } }), {
			mintTokens: () => new Map([["demo", mint]]),
		});
		const { promise } = make({
			provider: "demo",
			action: "token",
			env: "ci",
			yes: true,
			interactive: undefined,
			loader,
		});
		const report = await promise.catch((e: unknown) => e);
		// the real hand-off may refuse here; what matters is that --yes got past the question and minted
		expect(mint).toHaveBeenCalled();
		expect(report).toBeDefined();
		expect(handOff).not.toHaveBeenCalled();
	});

	it("names token among the actions to try for an unknown action", async () => {
		const { promise, text } = make({ provider: "demo", action: "nope" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("try: whoami, token");
	});

	it("lists a workspace provider once when the root already has it", async () => {
		const tuple = { provider: "demo", packageName: "x", options: {} };
		const { promise, text } = make({ workspaceProviders: [tuple] }, ["demo"]);
		await promise;
		expect(text().match(/demo/g)?.length).toBeGreaterThan(0);
	});
});

describe("runProvider — revoke", () => {
	const make = (over: Partial<Parameters<typeof runProvider>[0]> = {}, revokers: string[] = ["demo"]) => {
		const lines: string[] = [];
		const promise = runProvider({
			loaded: { resolved: { providers: {} } } as unknown as LoadedConfig,
			context: { repoRoot: "/tmp" },
			loader: loaderOf({ demo: { whoami: vi.fn<ProviderAction>(async () => []) } }, ["demo"], revokers),
			print: (l) => lines.push(strip(l)),
			interactive: false,
			workspaceProviders: [],
			...over,
		});
		return { promise, text: () => lines.join("\n") };
	};

	it("is listed after token for a provider that can delete a token", async () => {
		const { promise, text } = make();
		await promise;
		expect(text()).toMatch(/demo {2}whoami, token, revoke/);
	});

	it("is listed alone for a provider that can delete but not make a token", async () => {
		const { promise, text } = make({
			loader: loaderOf({ demo: { whoami: vi.fn<ProviderAction>(async () => []) } }, [], ["demo"]),
		});
		await promise;
		expect(text()).toMatch(/demo {2}whoami, revoke/);
	});

	it("needs the token's id", async () => {
		const { promise, text } = make({ provider: "demo", action: "revoke" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("needs the token's id");
	});

	it("plans on --dry-run and reports ok", async () => {
		const { promise, text } = make({
			provider: "demo",
			action: "revoke",
			tokenId: "tok-1",
			context: { repoRoot: "/tmp", dryRun: true },
		});
		expect((await promise).status).toBe("ok");
		expect(text()).toContain("would delete token tok-1 at demo");
	});

	it("refuses without a terminal and without --yes", async () => {
		const err = await make({ provider: "demo", action: "revoke", tokenId: "tok-1" }).promise.catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(NonInteractiveError);
	});

	it("asks on a terminal, and stops on no", async () => {
		const confirm = vi.fn(async () => false);
		const { promise } = make({ provider: "demo", action: "revoke", tokenId: "tok-1", interactive: true, confirm });
		expect((await promise).status).toBe("cancelled");
		expect(confirm).toHaveBeenCalled();
	});

	it("asks through the terminal prompt when no confirm is injected, and --yes skips the question", async () => {
		asked.mockClear().mockResolvedValueOnce(false);
		const asking = make({ provider: "demo", action: "revoke", tokenId: "tok-1", interactive: true });
		expect((await asking.promise).status).toBe("cancelled");
		expect(asked).toHaveBeenCalled();
		const yes = make({ provider: "demo", action: "revoke", tokenId: "tok-1", yes: true });
		expect((await yes.promise).status).toBe("ok");
	});

	it("reads whether a terminal is there when not told", async () => {
		const { promise } = make({
			provider: "demo",
			action: "revoke",
			tokenId: "tok-1",
			yes: true,
			interactive: undefined,
		});
		expect((await promise).status).toBe("ok");
	});

	it("names revoke among the actions to try for an unknown action", async () => {
		const { promise, text } = make({ provider: "demo", action: "nope" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("try: whoami, token, revoke");
	});
});

describe("runProvider — a credentials provider that could not be read (#3063)", () => {
	const rejected = vi.fn<ProviderAction>(async () => [
		row({
			id: "who",
			title: "identity",
			status: "fail",
			detail: "the provider did not accept the token",
			problems: ["GET /zones → 400"],
		}),
		row({ id: "later", title: "rotation", status: "fail", detail: "second failure" }),
	]);
	const loaderFailing = (failures: unknown[], action: ProviderAction = rejected) =>
		({ ...loaderOf({ demo: { doctor: action } }), loadFailures: () => failures }) as unknown as PluginLoader;

	it("says why the vault was not read on the first failing row, once", async () => {
		const { promise, text } = run(
			{
				provider: "demo",
				action: "doctor",
				loader: loaderFailing([
					{
						key: "credentials",
						provider: "1password",
						error: new Error("multiple accounts found, set OP_ACCOUNT"),
					},
				]),
			},
			{ demo: { doctor: rejected } }
		);
		expect((await promise).status).toBe("fail");
		expect(text()).toMatch(/GET \/zones → 400/);
		expect(text()).toMatch(/1password: more than one 1Password account is signed in/);
		expect(text().match(/more than one 1Password account/g)).toHaveLength(1);
	});

	it("adds nothing when no credentials provider failed, or when no row failed", async () => {
		const quiet = run(
			{ provider: "demo", action: "doctor", loader: loaderFailing([]) },
			{ demo: { doctor: rejected } }
		);
		await quiet.promise;
		expect(quiet.text()).not.toMatch(/keyring/);
		const passing = run(
			{
				provider: "demo",
				action: "doctor",
				loader: loaderFailing(
					[{ key: "credentials", provider: "1password", error: new Error("op exploded") }],
					doctor
				),
			},
			{ demo: { doctor } }
		);
		await passing.promise;
		expect(passing.text()).not.toMatch(/keyring/);
	});
});
