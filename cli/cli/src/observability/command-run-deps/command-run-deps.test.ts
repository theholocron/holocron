import { beforeEach, describe, expect, it, vi } from "vitest";

const { loadConfig, load, has, get, ctor } = vi.hoisted(() => ({
	loadConfig: vi.fn(),
	load: vi.fn(async () => {}),
	has: vi.fn(() => true),
	get: vi.fn(),
	ctor: vi.fn(),
}));

vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("../../plugin/index.js", () => ({
	PluginLoader: class {
		constructor(...args: unknown[]) {
			ctor(...args);
		}
		load = load;
		has = has;
		get = get;
	},
}));

import { AGENT_LOG_CHANNEL, createCommandRunDeps } from "./command-run-deps.js";

const logger = { info: vi.fn(), flush: vi.fn(async () => {}) };

describe("createCommandRunDeps", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		has.mockReturnValue(true);
		loadConfig.mockResolvedValue({ resolved: { org: "theholocron", notifications: { commandLog: "all" } } });
	});

	it("is disabled under test and hands the logger through", () => {
		const deps = createCommandRunDeps({ cwd: "/repo", logger });
		expect(deps.disabled).toBe(true);
		expect(deps.logger).toBe(logger);
	});

	it("reads the mode from the config, once, and builds no loader for it", async () => {
		const deps = createCommandRunDeps({ cwd: "/repo", logger });
		expect(await deps.mode()).toBe("all");
		expect(await deps.mode()).toBe("all");
		expect(loadConfig).toHaveBeenCalledTimes(1);
		expect(loadConfig).toHaveBeenCalledWith("/repo");
		expect(ctor).not.toHaveBeenCalled();
	});

	it("defaults the mode to agents", async () => {
		loadConfig.mockResolvedValue({ resolved: {} });
		expect(await createCommandRunDeps({ cwd: "/repo", logger }).mode()).toBe("agents");
	});

	it("posts the line to the agent-log channel of every notifications provider", async () => {
		const first = { send: vi.fn(async () => {}) };
		const second = { send: vi.fn(async () => {}) };
		get.mockReturnValue([first, second]);
		const deps = createCommandRunDeps({ cwd: "/repo", org: "acme", logger });
		await deps.post("a line");
		expect(ctor.mock.calls[0]?.[1]).toEqual({ repoRoot: "/repo", org: "acme" });
		expect(load).toHaveBeenCalledTimes(1);
		expect(first.send).toHaveBeenCalledWith(AGENT_LOG_CHANNEL, "a line");
		expect(second.send).toHaveBeenCalledWith("agent-log", "a line");
	});

	it("uses the config's org when --org is not given", async () => {
		get.mockReturnValue([]);
		await createCommandRunDeps({ cwd: "/repo", logger }).post("x");
		expect(ctor.mock.calls[0]?.[1]).toMatchObject({ org: "theholocron" });
	});

	it("posts nothing when no notifications provider is configured", async () => {
		has.mockReturnValue(false);
		await createCommandRunDeps({ cwd: "/repo", logger }).post("x");
		expect(get).not.toHaveBeenCalled();
	});

	it("lets a missing webhook (a throwing send) reach the recorder, which swallows it", async () => {
		get.mockReturnValue([
			{
				send: async () => {
					throw new Error("no webhook");
				},
			},
		]);
		await expect(createCommandRunDeps({ cwd: "/repo", logger }).post("x")).rejects.toThrow("no webhook");
	});
});
