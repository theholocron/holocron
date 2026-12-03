import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import { pushToLogTap, setLogTap } from "../log-tap/index.js";
import { AGENT_LOG_CHANNEL, createCommandRunDeps } from "./command-run-deps.js";

const logger = { info: vi.fn(), flush: vi.fn(async () => {}) };
const WEBHOOK = "https://discord.com/api/webhooks/1/token";
const base = { command: "sync specs", actor: { actor: "human" } as const, logger };

describe("createCommandRunDeps", () => {
	afterEach(() => vi.unstubAllEnvs());

	beforeEach(() => {
		vi.clearAllMocks();
		vi.stubEnv("HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG", WEBHOOK);
		has.mockReturnValue(true);
		loadConfig.mockResolvedValue({
			resolved: { org: "theholocron", providers: {}, notifications: { commandLog: "all" } },
		});
	});

	it("is disabled under test, hands the logger through and starts no thread", () => {
		const deps = createCommandRunDeps({ ...base, cwd: "/repo" });
		expect(deps.disabled).toBe(true);
		expect(deps.logger).toBe(logger);
		expect(deps.thread).toBeUndefined();
	});

	it("reads the mode from the config, once, and builds no loader for it", async () => {
		const deps = createCommandRunDeps({ ...base, cwd: "/repo" });
		expect(await deps.mode()).toBe("all");
		expect(await deps.mode()).toBe("all");
		expect(loadConfig).toHaveBeenCalledTimes(1);
		expect(loadConfig).toHaveBeenCalledWith("/repo");
		expect(ctor).not.toHaveBeenCalled();
	});

	it("defaults the mode to agents", async () => {
		loadConfig.mockResolvedValue({ resolved: {} });
		expect(await createCommandRunDeps({ ...base, cwd: "/repo" }).mode()).toBe("agents");
	});

	it("posts the line to the agent-log channel of every notifications provider", async () => {
		const first = { send: vi.fn(async () => {}) };
		const second = { send: vi.fn(async () => {}) };
		get.mockReturnValue([first, second]);
		const deps = createCommandRunDeps({ ...base, cwd: "/repo", org: "acme" });
		await deps.post("a line");
		expect(ctor.mock.calls[0]?.[1]).toEqual({ repoRoot: "/repo", org: "acme" });
		expect(load).toHaveBeenCalledTimes(1);
		expect(first.send).toHaveBeenCalledWith(WEBHOOK, "a line");
		expect(second.send).toHaveBeenCalledWith(WEBHOOK, "a line");
	});

	it("builds the loader from the notifications and credentials providers only", async () => {
		loadConfig.mockResolvedValue({
			resolved: {
				org: "theholocron",
				providers: { notifications: ["discord", {}], credentials: ["1password", {}], source: ["github", {}] },
			},
		});
		get.mockReturnValue([]);
		await createCommandRunDeps({ ...base, cwd: "/repo" }).post("x");
		expect(Object.keys(ctor.mock.calls[0]?.[0].providers)).toEqual(["notifications", "credentials"]);
	});

	it("starts loading the plugins when an agent's run starts, and not for a person's", async () => {
		const wait = () => new Promise((resolve) => setTimeout(resolve, 0));
		get.mockReturnValue([]);
		createCommandRunDeps({ ...base, cwd: "/repo", disabled: false });
		await wait();
		expect(ctor).not.toHaveBeenCalled();
		createCommandRunDeps({ ...base, cwd: "/repo", disabled: false, actor: { actor: "agent", agent: "claude" } });
		await wait();
		expect(ctor).toHaveBeenCalledTimes(1);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("does not start loading for a run that is left out", async () => {
		const wait = () => new Promise((resolve) => setTimeout(resolve, 0));
		createCommandRunDeps({ ...base, cwd: "/repo", disabled: true, actor: { actor: "agent", agent: "claude" } });
		createCommandRunDeps({
			...base,
			command: "dev",
			cwd: "/repo",
			disabled: false,
			actor: { actor: "agent", agent: "claude" },
		});
		await wait();
		expect(ctor).not.toHaveBeenCalled();
	});

	it("posts nothing, and builds no loader, when the channel's webhook is not in the environment", async () => {
		vi.stubEnv("HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG", "");
		const send = vi.fn(async () => {});
		get.mockReturnValue([{ send }]);
		await createCommandRunDeps({ ...base, cwd: "/repo" }).post("x");
		expect(send).not.toHaveBeenCalled();
		expect(ctor).not.toHaveBeenCalled();
	});

	it("reads the webhook under the bare name too", async () => {
		vi.stubEnv("HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG", "");
		vi.stubEnv("NOTIFY_WEBHOOK_AGENT_LOG", "https://discord.com/api/webhooks/2/bare");
		const send = vi.fn(async () => {});
		get.mockReturnValue([{ send }]);
		await createCommandRunDeps({ ...base, cwd: "/repo" }).post("y");
		expect(send).toHaveBeenCalledWith("https://discord.com/api/webhooks/2/bare", "y");
	});

	it("uses the config's org when --org is not given", async () => {
		get.mockReturnValue([]);
		await createCommandRunDeps({ ...base, cwd: "/repo" }).post("x");
		expect(ctor.mock.calls[0]?.[1]).toMatchObject({ org: "theholocron" });
	});

	it("posts nothing when no notifications provider is configured", async () => {
		has.mockReturnValue(false);
		await createCommandRunDeps({ ...base, cwd: "/repo" }).post("x");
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
		await expect(createCommandRunDeps({ ...base, cwd: "/repo" }).post("x")).rejects.toThrow("no webhook");
	});

	describe("the command thread", () => {
		const provider = () => ({
			send: vi.fn(async () => {}),
			sendWithId: vi.fn(async () => ({ id: "m1", channelId: "c1" })),
			startThread: vi.fn(async () => ({ id: "t1" })),
			postToThread: vi.fn(async () => {}),
		});
		const agent = { ...base, cwd: "/repo", actor: { actor: "agent", agent: "claude" } as const, disabled: false };

		beforeEach(() => {
			loadConfig.mockResolvedValue({ resolved: { providers: {}, notifications: { commandThreads: "agents" } } });
		});

		afterEach(() => setLogTap(undefined));

		it("opens a thread for an agent, copies the log lines into it and ends it with the run's line", async () => {
			const p = provider();
			get.mockReturnValue([{ send: vi.fn() }, p]);
			const deps = createCommandRunDeps(agent);
			pushToLogTap("[info] hello");
			expect(await deps.thread?.finish("the end")).toBe(true);
			expect(p.sendWithId).toHaveBeenCalledWith(
				AGENT_LOG_CHANNEL,
				expect.stringContaining("holocron sync specs")
			);
			expect(p.startThread).toHaveBeenCalledWith(
				{ id: "m1", channelId: "c1" },
				expect.stringContaining("holocron sync specs")
			);
			expect(p.postToThread).toHaveBeenCalledWith("t1", ["[info] hello", "the end"]);
		});

		it("shares one plugin load between the thread and the post", async () => {
			get.mockReturnValue([provider()]);
			const deps = createCommandRunDeps(agent);
			await deps.thread?.finish("x");
			await deps.post("y");
			expect(load).toHaveBeenCalledTimes(1);
		});

		it("opens nothing when no provider can thread, so the line goes to the channel", async () => {
			get.mockReturnValue([{ send: vi.fn() }]);
			expect(await createCommandRunDeps(agent).thread?.finish("x")).toBe(false);
		});

		it("opens nothing when no notifications provider is configured", async () => {
			has.mockReturnValue(false);
			expect(await createCommandRunDeps(agent).thread?.finish("x")).toBe(false);
		});

		it("is off by default", async () => {
			loadConfig.mockResolvedValue({ resolved: { providers: {} } });
			expect(await createCommandRunDeps(agent).thread?.finish("x")).toBe(false);
		});

		it("starts no thread for a skipped command", () => {
			expect(createCommandRunDeps({ ...agent, command: "dev" }).thread).toBeUndefined();
		});
	});
});
