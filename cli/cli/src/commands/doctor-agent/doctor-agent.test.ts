import { describe, expect, it, vi } from "vitest";

const createDoctorAgentPorts = vi.hoisted(() => vi.fn());
vi.mock("./doctor-agent-ports/doctor-agent-ports.js", () => ({ createDoctorAgentPorts }));

import type { LoadedConfig } from "../../config/index.js";
import type { EnvironmentEntry } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";
import type { TokenFileFs, TokenFileStat } from "../start-agent/agent-token-file/agent-token-file.type.js";
import { runDoctorAgent } from "./doctor-agent.js";
import type { DoctorAgentPorts } from "./doctor-agent.type.js";

const SECRET = "ops_the-service-account-token";
const FILE = "/home/me/.config/holocron/agent.token";
const DIR = "/home/me/.config/holocron";
const AGENT = "acme/demo - agent";
const NOW = new Date("2026-12-01T00:00:00Z");
const MODIFIED = Date.parse("2026-11-20T00:00:00Z");

const stat = (kind: "file" | "dir", mode: number): TokenFileStat => ({
	isFile: () => kind === "file",
	isDirectory: () => kind === "dir",
	isSymbolicLink: () => false,
	mode,
	uid: 501,
	mtimeMs: MODIFIED,
});
const goodFs = (over: Partial<TokenFileFs> = {}): TokenFileFs => ({
	platform: "darwin",
	uid: 501,
	lstat: (path) => (path === FILE ? stat("file", 0o100600) : path === DIR ? stat("dir", 0o040700) : undefined),
	readFile: () => `${SECRET}\n`,
	...over,
});

const entry = (name: string, value = "v"): EnvironmentEntry => ({ name, value, concealed: true });
const TOKENS: PluginToken[] = [
	{
		envName: "HOLOCRON_READ_TOKEN",
		keyringKey: "github.read",
		page: "https://github.com/settings/personal-access-tokens/new",
		expect: { permissions: { agent: { contents: "required", administration: "absent" } } },
	},
	{
		envName: "HOLOCRON_AXIOM_TOKEN",
		keyringKey: "axiom",
		expect: { permissions: { agent: { read: "required", query: "absent" } } },
	},
	{
		envName: "HOLOCRON_ADMIN_TOKEN",
		keyringKey: "github.admin",
		expect: { permissions: { prod: { administration: "required" } } },
	},
];

function setup(over: Partial<DoctorAgentPorts> & { readable?: string[]; agentEntries?: EnvironmentEntry[] } = {}) {
	const {
		readable = [],
		agentEntries = [entry("HOLOCRON_READ_TOKEN"), entry("HOLOCRON_AXIOM_TOKEN")],
		...ports
	} = over;
	const readEntries = vi.fn(async (environment: string, _token: string) => {
		if (environment === AGENT) return agentEntries;
		if (readable.includes(environment)) return [entry("X")];
		throw new Error(`op: "${environment}" isn't accessible with ${SECRET}`);
	});
	const value: DoctorAgentPorts = {
		env: {},
		home: "/home/me",
		fs: goodFs(),
		environmentName: async () => AGENT,
		readEntries,
		opInstalled: () => true,
		declaredTokens: async () => TOKENS,
		...ports,
	};
	return { value, readEntries };
}

async function run(over: Parameters<typeof setup>[0] = {}) {
	const { value, readEntries } = setup(over);
	const lines: string[] = [];
	const report = await runDoctorAgent({
		loaded: { resolved: {}, filepath: "/x" } as unknown as LoadedConfig,
		context: { repoRoot: "/repo" },
		ports: value,
		print: (line) => lines.push(line),
		now: () => NOW,
	});
	return { report, text: lines.join("\n"), readEntries, rows: new Map(report.rows.map((r) => [r.id, r])) };
}

describe("runDoctorAgent", () => {
	it("passes a setup that is private, readable, as narrow as it should be and complete", async () => {
		const { report, rows, text } = await run();
		expect(report.status).toBe("ok");
		expect([...rows.keys()]).toEqual([
			"agent-token-file",
			"agent-token-age",
			"agent-op",
			"agent-environment",
			"agent-narrow",
			"agent-tokens",
		]);
		expect(rows.get("agent-token-age")?.status).toBe("ok");
		expect(rows.get("agent-token-age")?.detail).toContain("11 days old");
		expect(rows.get("agent-environment")?.detail).toBe('"acme/demo - agent" is readable: 2 variable(s)');
		expect(rows.get("agent-narrow")?.detail).toContain("cannot read local, dev, ci, prod, preview");
		expect(rows.get("agent-tokens")?.detail).toBe("all 2 declared agent token(s) are there");
		expect(text).not.toContain(SECRET);
	});

	it("fails a token file past its rotation age, and still goes on to the other checks", async () => {
		const old = (path: string) => ({
			...(path === FILE ? stat("file", 0o100600) : stat("dir", 0o040700)),
			mtimeMs: Date.parse("2026-08-01T00:00:00Z"),
		});
		const { report, rows } = await run({
			fs: goodFs({ lstat: (path) => (path === FILE || path === DIR ? old(path) : undefined) }),
		});
		expect(report.status).toBe("fail");
		expect(rows.get("agent-token-age")?.status).toBe("fail");
		expect(rows.get("agent-token-age")?.detail).toContain("over the 90 days allowed");
		expect(rows.has("agent-tokens")).toBe(true);
	});

	it("skips the age when the file system gives no modified time", async () => {
		const bare = (path: string): TokenFileStat => {
			const { mtimeMs: _omitted, ...rest } = path === FILE ? stat("file", 0o100600) : stat("dir", 0o040700);
			return rest;
		};
		const { report, rows } = await run({
			fs: goodFs({ lstat: (path) => (path === FILE || path === DIR ? bare(path) : undefined) }),
		});
		expect(rows.get("agent-token-age")?.status).toBe("skip");
		expect(report.status).toBe("ok");
	});

	it("tries every other layer's Environment with the token, and only those", async () => {
		const { readEntries } = await run();
		expect(readEntries.mock.calls.map(([name]) => name)).toEqual([
			AGENT,
			"acme/demo - local",
			"acme/demo - dev",
			"acme/demo - ci",
			"acme/demo - prod",
			"acme/demo - preview",
		]);
		expect(readEntries.mock.calls.every(([, token]) => token === SECRET)).toBe(true);
	});

	it("is a skip, with the reason, when this machine has no token file: no agent is set up, nothing is broken", async () => {
		const { report, rows, readEntries } = await run({ fs: goodFs({ lstat: () => undefined }) });
		expect(report.status).toBe("skip");
		expect(report.reason).toContain("this machine has no agent set up");
		expect(rows.get("agent-token-file")?.status).toBe("skip");
		expect(readEntries).not.toHaveBeenCalled();
	});

	it("fails a token file that is there and not private, and goes no further", async () => {
		const { report, rows, readEntries } = await run({
			fs: goodFs({ lstat: (path) => (path === FILE ? stat("file", 0o100644) : stat("dir", 0o040700)) }),
		});
		expect(report.status).toBe("fail");
		expect(rows.get("agent-token-file")?.detail).toMatch(/its mode is 644/);
		expect(readEntries).not.toHaveBeenCalled();
	});

	it("fails when op is not installed, and goes no further", async () => {
		const { report, rows, readEntries } = await run({ opInstalled: () => false });
		expect(report.status).toBe("fail");
		expect(rows.get("agent-op")?.detail).toContain("brew install 1password-cli");
		expect(readEntries).not.toHaveBeenCalled();
	});

	it("fails when the Environment cannot be named", async () => {
		const { report, rows } = await run({
			environmentName: async () => {
				throw new Error("no origin remote");
			},
		});
		expect(report.status).toBe("fail");
		expect(rows.get("agent-environment")?.detail).toBe("cannot name it: no origin remote");
	});

	it("fails when the token cannot read the agent Environment, takes the token out of the error, and checks nothing else", async () => {
		const readEntries = vi.fn(async () => {
			throw new Error(`op: ${SECRET} is not authorized`);
		});
		const { report, rows, text } = await run({ readEntries });
		expect(report.status).toBe("fail");
		expect(rows.get("agent-environment")?.detail).toBe(
			`could not read "${AGENT}": op: [redacted] is not authorized`
		);
		expect(text).not.toContain(SECRET);
		expect(rows.has("agent-narrow")).toBe(false);
		expect(readEntries).toHaveBeenCalledTimes(1);
	});

	it("fails a Service Account that can read another layer, naming each Environment", async () => {
		const { report, rows } = await run({ readable: ["acme/demo - dev", "acme/demo - prod"] });
		expect(report.status).toBe("fail");
		const narrow = rows.get("agent-narrow")!;
		expect(narrow.status).toBe("fail");
		expect(narrow.detail).toContain("it can read 2 other Environment(s)");
		expect(narrow.problems).toEqual(['can read "acme/demo - dev"', 'can read "acme/demo - prod"']);
	});

	it("lists the agent tokens still to make, with where and what each needs", async () => {
		const { report, rows } = await run({
			agentEntries: [entry("HOLOCRON_AXIOM_TOKEN"), entry("HOLOCRON_READ_TOKEN", "")],
		});
		expect(report.status).toBe("ok");
		const tokens = rows.get("agent-tokens")!;
		expect(tokens.status).toBe("skip");
		expect(tokens.detail).toBe("1 of 2 agent token(s) still to make");
		expect(tokens.problems).toEqual([
			"HOLOCRON_READ_TOKEN: make it at https://github.com/settings/personal-access-tokens/new; it needs contents; it must not have administration (the agent layer's rules)",
		]);
	});

	it("names the variables the plugins do not declare for the agent layer, as information", async () => {
		const { rows } = await run({
			agentEntries: [
				entry("HOLOCRON_READ_TOKEN"),
				entry("HOLOCRON_AXIOM_TOKEN"),
				entry("HOLOCRON_AXIOM_DATASET"),
			],
		});
		expect(rows.get("agent-extras")).toMatchObject({
			status: "skip",
			detail: "info: 1 variable(s) the plugins do not declare for the agent layer: HOLOCRON_AXIOM_DATASET",
		});
	});

	it("skips the token list, and still finishes, when the plugins' tokens cannot be read", async () => {
		const { report, rows } = await run({
			declaredTokens: async () => {
				throw new Error(`cannot import ${SECRET}`);
			},
		});
		expect(report.status).toBe("ok");
		expect(rows.get("agent-tokens")?.detail).toBe(
			"could not read the plugins' declared tokens: cannot import [redacted]"
		);
	});

	it("builds the real ports from the config and the context when none are given", async () => {
		const { value } = setup();
		createDoctorAgentPorts.mockReturnValue(value);
		const input = {
			loaded: { resolved: {}, filepath: "/x" } as unknown as LoadedConfig,
			context: { repoRoot: "/r" },
		};
		const report = await runDoctorAgent({ ...input, print: () => undefined });
		expect(createDoctorAgentPorts).toHaveBeenCalledWith({ ...input, print: expect.any(Function) });
		expect(report.status).toBe("ok");
	});

	it("prints to the console when no printer is given", async () => {
		const { value } = setup();
		const spy = vi.spyOn(console, "log").mockImplementation(() => {});
		await runDoctorAgent({
			loaded: { resolved: {}, filepath: "/x" } as unknown as LoadedConfig,
			context: { repoRoot: "/r" },
			ports: value,
		});
		expect(spy).toHaveBeenCalled();
		spy.mockRestore();
	});
});
