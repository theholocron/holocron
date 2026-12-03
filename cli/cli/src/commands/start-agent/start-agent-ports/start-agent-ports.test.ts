import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const readAgentEntries = vi.hoisted(() => vi.fn());
const resolveEnvironmentId = vi.hoisted(() => vi.fn());
const loadConfig = vi.hoisted(() => vi.fn());
const applyResolvedConfig = vi.hoisted(() => vi.fn());
const PluginLoader = vi.hoisted(() =>
	vi.fn(function (this: Record<string, unknown>, resolved: unknown, context: unknown) {
		this["resolved"] = resolved;
		this["context"] = context;
	})
);
vi.mock("../read-agent-entries/read-agent-entries.js", () => ({ readAgentEntries }));
vi.mock("../../secrets-sync/resolve-environment-id/index.js", () => ({ resolveEnvironmentId }));
vi.mock("../../../config/index.js", () => ({ loadConfig }));
vi.mock("../../apply-resolved-config/index.js", () => ({ applyResolvedConfig }));
vi.mock("../../../plugin/index.js", () => ({ PluginLoader }));

import type { ReadAgentEntriesDeps } from "../read-agent-entries/read-agent-entries.type.js";
import { spawnForeground } from "../spawn-foreground/spawn-foreground.js";
import { createStartAgentPorts } from "./start-agent-ports.js";

const context = { cwd: "/repo", tokens: { cliToken: "t" } };
let dir: string;

beforeEach(() => {
	vi.clearAllMocks();
	dir = mkdtempSync(join(tmpdir(), "agent-ports-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("createStartAgentPorts, on this machine", () => {
	it("uses this process's environment, the home directory and the real file system", () => {
		const ports = createStartAgentPorts(context);
		expect(ports.env).toBe(process.env);
		expect(ports.home).toBe(homedir());
		expect(ports.fs.platform).toBe(process.platform);
		expect(ports.fs.uid).toBe(process.getuid?.());
		expect(ports.spawn).toBe(spawnForeground);
	});

	it("looks at a path without following a link, and reports one that is not there as absent", () => {
		const { fs } = createStartAgentPorts(context);
		const file = join(dir, "agent.token");
		writeFileSync(file, "ops_x\n", { mode: 0o600 });
		symlinkSync(file, join(dir, "link"));
		mkdirSync(join(dir, "sub"));
		expect(fs.lstat(file)?.isFile()).toBe(true);
		expect(fs.lstat(join(dir, "link"))?.isSymbolicLink()).toBe(true);
		expect(fs.lstat(join(dir, "sub"))?.isDirectory()).toBe(true);
		expect(fs.lstat(join(dir, "missing"))).toBeUndefined();
		expect(fs.readFile(file)).toBe("ops_x\n");
	});

	it("names the agent Environment from the repository at the working directory", async () => {
		resolveEnvironmentId.mockResolvedValue("acme/demo - agent");
		const ports = createStartAgentPorts(context);
		await expect(ports.environmentName()).resolves.toBe("acme/demo - agent");
		expect(resolveEnvironmentId).toHaveBeenCalledWith("agent", { repoRoot: "/repo" });
	});

	it("reads the Environment through the real config and plugin loader, with the organization when there is one", async () => {
		readAgentEntries.mockResolvedValue([]);
		const ports = createStartAgentPorts({ ...context, org: "acme" });
		await ports.readEntries("acme/demo - agent", "ops_token");
		const [input, deps] = readAgentEntries.mock.calls[0]! as [Record<string, unknown>, ReadAgentEntriesDeps];
		expect(input).toEqual({
			environment: "acme/demo - agent",
			token: "ops_token",
			cwd: "/repo",
			org: "acme",
			tokens: { cliToken: "t" },
		});
		expect(deps.env).toBe(process.env);
		expect(deps.loadConfig).toBe(loadConfig);
		expect(deps.applyResolvedConfig).toBe(applyResolvedConfig);
		const loader = deps.makeLoader({ name: "demo" } as never, { repoRoot: "/repo", dryRun: false });
		expect(PluginLoader).toHaveBeenCalledWith({ name: "demo" }, { repoRoot: "/repo", dryRun: false });
		expect(loader).toBeInstanceOf(PluginLoader);
	});

	it("leaves the organization out of the read when none was given", async () => {
		readAgentEntries.mockResolvedValue([]);
		await createStartAgentPorts(context).readEntries("e", "t");
		expect(readAgentEntries.mock.calls[0]![0]).not.toHaveProperty("org");
	});
});

describe("createStartAgentPorts, with parts of the machine replaced", () => {
	it("uses what it is given", async () => {
		const fs = { platform: "linux", uid: 1, lstat: () => undefined, readFile: () => "" };
		const readDeps = { env: {} } as unknown as ReadAgentEntriesDeps;
		const environmentFor = vi.fn(async () => "x - agent");
		readAgentEntries.mockResolvedValue([{ name: "A", value: "b", concealed: false }]);
		const ports = createStartAgentPorts(context, { env: { A: "1" }, home: "/h", fs, environmentFor, readDeps });
		expect(ports.env).toEqual({ A: "1" });
		expect(ports.home).toBe("/h");
		expect(ports.fs).toBe(fs);
		await expect(ports.environmentName()).resolves.toBe("x - agent");
		expect(environmentFor).toHaveBeenCalledWith("agent", "/repo");
		await ports.readEntries("e", "t");
		expect(readAgentEntries.mock.calls[0]![1]).toBe(readDeps);
	});
});
