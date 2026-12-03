import { beforeEach, describe, expect, it, vi } from "vitest";

const spawnSync = vi.hoisted(() => vi.fn());
const createStartAgentPorts = vi.hoisted(() => vi.fn());
const defaultProviderTokens = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", () => ({ spawnSync }));
vi.mock("../../start-agent/start-agent-ports/start-agent-ports.js", () => ({ createStartAgentPorts }));
vi.mock("../../probe/probe-token/index.js", () => ({ defaultProviderTokens }));

import type { LoadedConfig } from "../../../config/index.js";
import { createDoctorAgentPorts } from "./doctor-agent-ports.js";

const launcher = {
	env: { A: "1" },
	home: "/h",
	fs: { platform: "linux" },
	environmentName: vi.fn(),
	readEntries: vi.fn(),
};
const loaded = (providers: Record<string, unknown>) =>
	({ filepath: "/repo/holocron.config.ts", resolved: { providers } }) as unknown as LoadedConfig;

beforeEach(() => {
	vi.clearAllMocks();
	createStartAgentPorts.mockReturnValue(launcher);
	defaultProviderTokens.mockReturnValue(async () => []);
});

describe("createDoctorAgentPorts", () => {
	it("is the launcher's own ports, built from where the command ran and what it was given", () => {
		const ports = createDoctorAgentPorts({
			loaded: loaded({}),
			context: { repoRoot: "/repo", cliToken: "t", cliTokens: { github: "g" }, org: "acme" },
		});
		expect(createStartAgentPorts).toHaveBeenCalledWith({
			cwd: "/repo",
			tokens: { cliToken: "t", cliTokens: { github: "g" } },
			org: "acme",
		});
		expect(ports).toMatchObject({
			env: launcher.env,
			home: "/h",
			fs: launcher.fs,
			environmentName: launcher.environmentName,
			readEntries: launcher.readEntries,
		});
	});

	it("leaves out the tokens and the organization nobody gave", () => {
		createDoctorAgentPorts({ loaded: loaded({}), context: { repoRoot: "/repo" } });
		expect(createStartAgentPorts).toHaveBeenCalledWith({ cwd: "/repo", tokens: {} });
	});

	it("says op is installed when it runs and exits 0", () => {
		spawnSync.mockReturnValue({ status: 0 });
		const ports = createDoctorAgentPorts({ loaded: loaded({}), context: { repoRoot: "/repo" } });
		expect(ports.opInstalled()).toBe(true);
		expect(spawnSync).toHaveBeenCalledWith("op", ["--version"], { stdio: "ignore" });
	});

	it.each([
		["it cannot be started", { error: new Error("ENOENT"), status: null }],
		["it exits non-zero", { status: 1 }],
	])("says op is not installed when %s", (_why, result) => {
		spawnSync.mockReturnValue(result);
		expect(createDoctorAgentPorts({ loaded: loaded({}), context: { repoRoot: "/repo" } }).opInstalled()).toBe(
			false
		);
	});

	it("collects the tokens of every configured provider once, and skips a plugin that cannot be read", async () => {
		const github = [{ envName: "G", keyringKey: "g" }];
		const axiom = [{ envName: "A", keyringKey: "a" }];
		defaultProviderTokens.mockReturnValue(async (provider: string) => {
			if (provider === "broken") throw new Error("cannot import");
			return provider === "github" ? github : axiom;
		});
		const config = loaded({
			source: { cardinality: "single", tuple: { provider: "github" } },
			issues: { cardinality: "single", tuple: { provider: "github" } },
			logs: { cardinality: "single", tuple: { provider: "axiom" } },
			vault: { cardinality: "many", tuples: [{ provider: "broken" }] },
		});
		const ports = createDoctorAgentPorts({ loaded: config, context: { repoRoot: "/repo" } });
		expect(defaultProviderTokens).toHaveBeenCalledWith(config);
		await expect(ports.declaredTokens()).resolves.toEqual([...github, ...axiom]);
	});
});
