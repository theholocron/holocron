import { describe, expect, it, vi } from "vitest";

import type { TokenFileFs, TokenFileStat } from "../agent-token-file/agent-token-file.type.js";
import { runStartAgent } from "./run-start-agent.js";
import type { StartAgentPorts } from "./run-start-agent.type.js";

const SECRET = "ops_the-service-account-token";
const VALUE = "ghp_agent-only-value";
const FILE = "/home/me/.config/holocron/agent.token";
const DIR = "/home/me/.config/holocron";

const stat = (kind: "file" | "dir", mode: number): TokenFileStat => ({
	isFile: () => kind === "file",
	isDirectory: () => kind === "dir",
	isSymbolicLink: () => false,
	mode,
	uid: 501,
});
const goodFs = (over: Partial<TokenFileFs> = {}): TokenFileFs => ({
	platform: "darwin",
	uid: 501,
	lstat: (path) => (path === FILE ? stat("file", 0o100600) : path === DIR ? stat("dir", 0o040700) : undefined),
	readFile: () => `${SECRET}\n`,
	...over,
});

function ports(over: Partial<StartAgentPorts> = {}) {
	const spawn = vi.fn(async () => 0);
	const readEntries = vi.fn(async () => [
		{ name: "HOLOCRON_READ_TOKEN", value: VALUE, concealed: true },
		{ name: "PATH", value: "/evil", concealed: false },
	]);
	const value: StartAgentPorts = {
		env: { PATH: "/usr/bin", OP_SERVICE_ACCOUNT_TOKEN: "ops_from-the-shell" },
		home: "/home/me",
		fs: goodFs(),
		environmentName: async () => "acme/demo - agent",
		readEntries,
		spawn,
		...over,
	};
	return { value, spawn, readEntries };
}

async function run(over: Partial<StartAgentPorts> = {}, input: { command?: string[]; dryRun?: boolean } = {}) {
	const p = ports(over);
	const lines: string[] = [];
	const result = await runStartAgent({
		command: input.command ?? ["claude", "--model", "x"],
		ports: p.value,
		...(input.dryRun ? { dryRun: true } : {}),
		print: (line) => lines.push(line),
	});
	return { result, text: lines.join("\n"), ...p };
}

describe("runStartAgent", () => {
	it("starts the program with the Environment's variables and without the Service Account's token", async () => {
		const { result, spawn, readEntries } = await run();
		expect(result).toMatchObject({ status: "ok", exitCode: 0 });
		expect(readEntries).toHaveBeenCalledWith("acme/demo - agent", SECRET);
		const [program, args, env] = spawn.mock.calls[0]! as unknown as [string, string[], Record<string, string>];
		expect(program).toBe("claude");
		expect(args).toEqual(["--model", "x"]);
		expect(env["HOLOCRON_READ_TOKEN"]).toBe(VALUE);
		expect(env["HOLOCRON_ENVIRONMENT"]).toBe("agent");
		expect(env["PATH"]).toBe("/usr/bin");
		expect(Object.values(env)).not.toContain(SECRET);
		expect(Object.keys(env).some((name) => name.startsWith("OP_"))).toBe(false);
	});

	it("passes the program's exit code on", async () => {
		const { result } = await run({ spawn: async () => 7 });
		expect(result).toMatchObject({ status: "ok", exitCode: 7 });
	});

	it("names the token file, the Environment and the variables, and what it left out, never a value", async () => {
		const { text } = await run();
		expect(text).toContain("agent.token");
		expect(text).toContain('"acme/demo - agent": 1 variable(s) for the agent: HOLOCRON_READ_TOKEN');
		expect(text).toContain("PATH: decides what runs");
		expect(text).not.toContain(SECRET);
		expect(text).not.toContain(VALUE);
	});

	it("shows no row for skipped names when every variable can be given", async () => {
		const { result } = await run({
			readEntries: async () => [{ name: "HOLOCRON_READ_TOKEN", value: VALUE, concealed: true }],
		});
		expect(result.rows.map((r) => r.id)).toEqual(["token-file", "environment", "start"]);
	});

	it("stops, naming the program to give, when there is none", async () => {
		const { result, spawn, text } = await run({}, { command: [] });
		expect(result).toMatchObject({ status: "fail", exitCode: 1 });
		expect(text).toContain("holocron start agent -- claude");
		expect(spawn).not.toHaveBeenCalled();
	});

	it("stops at a token file that is not private, before reading anything", async () => {
		const { result, readEntries, text } = await run({
			fs: goodFs({ lstat: (path) => (path === FILE ? stat("file", 0o100644) : stat("dir", 0o040700)) }),
		});
		expect(result.status).toBe("fail");
		expect(text).toMatch(/its mode is 644/);
		expect(readEntries).not.toHaveBeenCalled();
	});

	it("stops when the repository has no usable remote to name the Environment from", async () => {
		const { result, text, readEntries } = await run({
			environmentName: async () => {
				throw new Error("no origin remote");
			},
		});
		expect(result.status).toBe("fail");
		expect(text).toContain("cannot name it: no origin remote");
		expect(readEntries).not.toHaveBeenCalled();
	});

	it("stops when the Environment cannot be read, and takes the token out of the error's text", async () => {
		const { result, text, spawn } = await run({
			readEntries: async () => {
				throw new Error(`op: ${SECRET} is not authorized`);
			},
		});
		expect(result.status).toBe("fail");
		expect(text).toContain('could not read "acme/demo - agent": op: [redacted] is not authorized');
		expect(text).not.toContain(SECRET);
		expect(spawn).not.toHaveBeenCalled();
	});

	it("stops when the Environment holds nothing the agent can be given", async () => {
		const { result, text, spawn } = await run({
			readEntries: async () => [{ name: "HOLOCRON_READ_TOKEN", value: "", concealed: true }],
		});
		expect(result.status).toBe("fail");
		expect(text).toContain("holds no variable the agent can be given");
		expect(spawn).not.toHaveBeenCalled();
	});

	it("starts nothing on a dry run, and says what it would do", async () => {
		const { result, spawn, text } = await run({}, { dryRun: true });
		expect(result).toMatchObject({ status: "ok", exitCode: 0 });
		expect(text).toContain("dry run: would start `claude`");
		expect(spawn).not.toHaveBeenCalled();
	});

	it("reports a program that cannot be started, and exits 1", async () => {
		const { result, text } = await run({
			spawn: async () => {
				throw new Error("spawn claude ENOENT");
			},
		});
		expect(result).toMatchObject({ status: "fail", exitCode: 1 });
		expect(text).toContain("could not start `claude`: spawn claude ENOENT");
	});

	it("prints to the console when no printer is given", async () => {
		const spy = vi.spyOn(console, "log").mockImplementation(() => {});
		const p = ports();
		await runStartAgent({ command: ["true"], ports: p.value });
		expect(spy).toHaveBeenCalled();
		spy.mockRestore();
	});
});
