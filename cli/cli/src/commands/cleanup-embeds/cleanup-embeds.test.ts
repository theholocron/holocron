import { confirm } from "@inquirer/prompts";
import { NonInteractiveError } from "@theholocron/kyber/ui";
import { fakeLogger } from "@theholocron/observability/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import type { HideLinkPreviewsInput, HideLinkPreviewsResult, Notifications } from "../../plugin/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { pickPreviewHider, runCleanupEmbeds } from "./cleanup-embeds.js";

vi.mock("@inquirer/prompts", () => ({ confirm: vi.fn(async () => true) }));

function loadedFrom(raw: Parameters<typeof resolveConfig>[0]): LoadedConfig {
	return { resolved: resolveConfig(raw), filepath: "/tmp/test/holocron.config.json" };
}

const result = (over: Partial<HideLinkPreviewsResult> = {}): HideLinkPreviewsResult => ({
	read: 50,
	toHide: 3,
	hidden: 0,
	skipped: 0,
	failed: 0,
	left: 0,
	ids: [],
	...over,
});

/** A provider that finds 3 messages to hide per channel, and hides them unless asked only to read. */
function hider(over: (input: HideLinkPreviewsInput) => HideLinkPreviewsResult | undefined = () => undefined) {
	return vi.fn(async (input: HideLinkPreviewsInput) => {
		const custom = over(input);
		if (custom) return custom;
		return input.dryRun ? result() : result({ hidden: 3, ids: ["1", "2", "3"] });
	});
}

function fakeNotifications(hideLinkPreviews: Notifications["hideLinkPreviews"] = hider()): Notifications {
	return {
		key: "notifications",
		providerName: "discord",
		send: async () => {},
		hideLinkPreviews,
	} as Notifications;
}

function setup(
	notifications: Notifications,
	opts: {
		dryRun?: boolean;
		yes?: boolean;
		channels?: string[];
		limit?: number;
		provider?: string;
		interactive?: boolean;
		confirm?: (message: string) => Promise<boolean>;
		providers?: Notifications[];
		bare?: boolean;
	} = {}
) {
	const loaded = loadedFrom({ name: "demo", providers: { notifications: ["discord"] } });
	const importer = vi.fn(async (pkg: string) => {
		if (pkg !== "@theholocron/holocron-plugin-discord") throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return {
			createPlugin: () => ({ name: "discord", capabilities: { notifications: () => notifications } }),
		} as unknown as Awaited<ReturnType<PluginImporter>>;
	});
	const loader = new PluginLoader(loaded.resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter);
	const lines: string[] = [];
	return {
		lines,
		run: () =>
			runCleanupEmbeds({
				loaded,
				context: { repoRoot: "/tmp/test", ...(opts.dryRun ? { dryRun: true } : {}) },
				loader,
				...(opts.bare ? {} : { print: (l: string) => lines.push(l), logger: fakeLogger() }),
				...(opts.yes ? { yes: true } : {}),
				...(opts.channels ? { channels: opts.channels } : {}),
				...(opts.limit !== undefined ? { limit: opts.limit } : {}),
				...(opts.provider ? { provider: opts.provider } : {}),
				...(opts.interactive !== undefined ? { interactive: opts.interactive } : {}),
				...(opts.confirm ? { confirm: opts.confirm } : {}),
			}),
	};
}

const without = (): Notifications => ({ ...fakeNotifications(), hideLinkPreviews: undefined }) as Notifications;

const callsOf = (fn: Notifications["hideLinkPreviews"]) =>
	(fn as unknown as ReturnType<typeof hider>).mock.calls.map(([input]) => input);

describe("runCleanupEmbeds", () => {
	it("reads the four default channels first, then hides with --yes", async () => {
		const fn = hider();
		const { run, lines } = setup(fakeNotifications(fn), { yes: true });
		const report = await run();
		expect(callsOf(fn)).toEqual([
			...["alerts", "releases", "deploys", "sync"].map((channel) => ({ channel, limit: 200, dryRun: true })),
			...["alerts", "releases", "deploys", "sync"].map((channel) => ({ channel, limit: 200 })),
		]);
		expect(report).toMatchObject({ status: "ok", hidden: 12 });
		expect(lines.join("\n")).toContain("hid the previews of 3 messages");
		expect(lines.at(-1)).toBe("4 ok, 0 fail, 0 skipped");
	});

	it("takes the channels named, with or without a leading #, once each, and the limit", async () => {
		const fn = hider();
		await setup(fakeNotifications(fn), { yes: true, channels: ["#alerts", "alerts", "ops"], limit: 20 }).run();
		expect(callsOf(fn).filter((c) => c.dryRun)).toEqual([
			{ channel: "alerts", limit: 20, dryRun: true },
			{ channel: "ops", limit: 20, dryRun: true },
		]);
	});

	it("reads and counts on a dry run and edits nothing", async () => {
		const fn = hider();
		const { run, lines } = setup(fakeNotifications(fn), { dryRun: true, channels: ["alerts"] });
		const report = await run();
		expect(callsOf(fn)).toEqual([{ channel: "alerts", limit: 200, dryRun: true }]);
		expect(report).toMatchObject({ status: "dry-run", hidden: 0 });
		expect(lines.join("\n")).toContain("would hide previews of 3 messages");
		expect(lines.join("\n")).toContain("would hide the previews of 3 messages; nothing was edited");
	});

	it("asks first, naming the channels and the count, and edits when the answer is yes", async () => {
		const fn = hider();
		const confirm = vi.fn(async () => true);
		const report = await setup(fakeNotifications(fn), {
			interactive: true,
			confirm,
			channels: ["alerts", "sync"],
		}).run();
		expect(confirm).toHaveBeenCalledWith(
			"Hide the link previews of 6 messages in #alerts, #sync? The links stay; the cards go."
		);
		expect(report).toMatchObject({ status: "ok", hidden: 6 });
	});

	it("edits nothing when the answer is no", async () => {
		const fn = hider();
		const { run, lines } = setup(fakeNotifications(fn), {
			interactive: true,
			confirm: async () => false,
			channels: ["alerts"],
		});
		expect((await run()).status).toBe("cancelled");
		expect(callsOf(fn).every((c) => c.dryRun)).toBe(true);
		expect(lines.join("\n")).toContain("nothing was edited");
	});

	it("refuses without a terminal unless --yes is given, having edited nothing", async () => {
		const fn = hider();
		await expect(setup(fakeNotifications(fn), { interactive: false }).run()).rejects.toBeInstanceOf(
			NonInteractiveError
		);
		expect(callsOf(fn).every((c) => c.dryRun)).toBe(true);
	});

	it("says so, and asks nothing, when there is nothing to hide", async () => {
		const fn = hider((input) => (input.dryRun ? result({ toHide: 0, skipped: 2 }) : undefined));
		const confirm = vi.fn(async () => true);
		const { run, lines } = setup(fakeNotifications(fn), { interactive: true, confirm, channels: ["alerts"] });
		const report = await run();
		expect(report).toMatchObject({ status: "ok", hidden: 0 });
		expect(confirm).not.toHaveBeenCalled();
		expect(callsOf(fn)).toHaveLength(1);
		expect(lines.join("\n")).toContain("2 left alone (an embed built on purpose)");
		expect(lines.at(-1)).toBe("1 ok, 0 fail, 0 skipped");
	});

	it("fails a channel that is not a text channel and cleans the rest", async () => {
		const fn = hider((input) => {
			if (input.channel === "prs")
				throw new Error("link-preview cleanups name the channel `prs`, which does not exist");
			return undefined;
		});
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["prs", "alerts"] });
		const report = await run();
		expect(report.status).toBe("fail");
		expect(report.hidden).toBe(3);
		expect(lines.join("\n")).toContain("could not read: link-preview cleanups name the channel `prs`");
		expect(lines.at(-1)).toBe("1 ok, 1 fail, 0 skipped");
	});

	it("exits with a failure when nothing can be hidden and a channel could not be read", async () => {
		const fn = hider(() => {
			throw new Error("no such channel");
		});
		const report = await setup(fakeNotifications(fn), { yes: true, channels: ["nope"] }).run();
		expect(report.status).toBe("fail");
	});

	it("reports a 403 naming Manage Messages as a failing row with what is left", async () => {
		const problem =
			"Discord refused: the bot lacks Manage Messages in #alerts. Re-invite it: https://discord.test/invite";
		const fn = hider((input) =>
			input.dryRun ? undefined : result({ hidden: 0, failed: 1, left: 2, stopped: "forbidden", problem })
		);
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts"] });
		const report = await run();
		expect(report.status).toBe("fail");
		const text = lines.join("\n");
		expect(text).toContain("Manage Messages");
		expect(text).toContain("2 messages left; run the command again");
		expect(text).toContain("1 message could not be edited");
		expect(lines.at(-1)).toBe("0 ok, 1 fail, 0 skipped");
	});

	it("says a webhook this app did not make is left alone, apart from an embed built on purpose", async () => {
		const fn = hider((input) =>
			input.dryRun
				? result({ toHide: 3, skipped: 2, foreign: 4, gone: 0 })
				: result({ toHide: 3, hidden: 2, gone: 1, skipped: 2, foreign: 4, ids: ["1", "2"] })
		);
		const { run, lines } = setup(fakeNotifications(fn), { dryRun: true, channels: ["alerts"] });
		await run();
		const text = lines.join("\n");
		expect(text).toContain("2 left alone (an embed built on purpose)");
		expect(text).toContain("4 left alone (a webhook this app did not make)");
		expect(text).not.toContain("already gone");
		const real = setup(fakeNotifications(fn), { yes: true, channels: ["alerts"] });
		await real.run();
		expect(real.lines.join("\n")).toContain("4 left alone (a webhook this app did not make)");
	});

	it("counts a message that was already gone", async () => {
		const fn = hider(() => result({ toHide: 3, gone: 2 }));
		const { run, lines } = setup(fakeNotifications(fn), { dryRun: true, channels: ["alerts"] });
		await run();
		expect(lines.join("\n")).toContain("2 already gone");
	});

	it("fails the reading row, before any question, for messages the provider cannot edit", async () => {
		const problem =
			"could not read the webhooks of #alerts (403), so 2 messages written by a webhook were not edited";
		const fn = hider(() => result({ toHide: 0, failed: 2, problem }));
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts"] });
		const report = await run();
		expect(report.status).toBe("fail");
		expect(lines.join("\n")).toContain(problem);
		const bare = hider(() => result({ toHide: 0, failed: 1 }));
		expect((await setup(fakeNotifications(bare), { yes: true, channels: ["alerts"] }).run()).status).toBe("fail");
	});

	it("reports a rate limit as a failing row with the count left, without a crash", async () => {
		const fn = hider((input) =>
			input.dryRun ? undefined : result({ hidden: 1, left: 2, stopped: "rate-limited", problem: "slow down" })
		);
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts"] });
		const report = await run();
		expect(report).toMatchObject({ status: "fail", hidden: 1 });
		expect(lines.join("\n")).toContain("2 messages left; run the command again");
	});

	it("counts an edit that failed with no problem text and none left as a failing row", async () => {
		const fn = hider((input) => (input.dryRun ? undefined : result({ hidden: 2, failed: 1 })));
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts"] });
		const report = await run();
		expect(report).toMatchObject({ status: "fail", hidden: 2 });
		const text = lines.join("\n");
		expect(text).toContain("1 message could not be edited");
		expect(text).not.toContain("left; run the command again");
	});

	it("lists the channels it could read on a dry run even when another could not be read", async () => {
		const fn = hider((input) => {
			if (input.channel === "nope") throw new Error("no such channel");
			return undefined;
		});
		const { run, lines } = setup(fakeNotifications(fn), { dryRun: true, channels: ["nope", "alerts"] });
		const report = await run();
		expect(report).toMatchObject({ status: "dry-run" });
		expect(report.channels).toEqual([
			{ channel: "nope", message: "no such channel" },
			{ channel: "alerts", result: result() },
		]);
		expect(lines.join("\n")).toContain("could not read: no such channel");
	});

	it("prints to the console and logs through the command logger when none is passed in", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		try {
			await setup(fakeNotifications(), { dryRun: true, channels: ["alerts"], bare: true }).run();
			expect(log).toHaveBeenCalled();
		} finally {
			log.mockRestore();
		}
	});

	describe("with no terminal setting passed in, it reads the real one", () => {
		const setTty = (value: boolean) =>
			Object.defineProperty(process.stdin, "isTTY", { value, configurable: true, writable: true });
		const before = process.stdin.isTTY;
		afterEach(() => setTty(before as boolean));

		it("refuses without a terminal", async () => {
			setTty(false);
			await expect(setup(fakeNotifications(), { channels: ["alerts"] }).run()).rejects.toBeInstanceOf(
				NonInteractiveError
			);
		});

		it("asks with the prompt library on a terminal, and edits on a yes", async () => {
			setTty(true);
			vi.mocked(confirm).mockResolvedValueOnce(true);
			const report = await setup(fakeNotifications(), { channels: ["alerts"] }).run();
			expect(confirm).toHaveBeenLastCalledWith(
				expect.objectContaining({ default: false, message: expect.stringContaining("#alerts") })
			);
			expect(report).toMatchObject({ status: "ok", hidden: 3 });
		});
	});

	it("reports an edit pass that throws and still does the other channels", async () => {
		const fn = hider((input) => {
			if (!input.dryRun && input.channel === "alerts") throw new Error("socket closed");
			return undefined;
		});
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts", "sync"] });
		const report = await run();
		expect(report).toMatchObject({ status: "fail", hidden: 3 });
		expect(lines.join("\n")).toContain("could not hide: socket closed");
	});

	it("keeps the row of a channel with nothing to hide when others are edited", async () => {
		const fn = hider((input) => (input.dryRun && input.channel === "sync" ? result({ toHide: 0 }) : undefined));
		const { run, lines } = setup(fakeNotifications(fn), { yes: true, channels: ["alerts", "sync"] });
		const report = await run();
		expect(report).toMatchObject({ status: "ok", hidden: 3 });
		expect(report.channels.map((c) => c.channel)).toEqual(["alerts", "sync"]);
		expect(lines.join("\n")).toContain("#sync    read 50 messages, nothing to hide");
	});

	it("never prints a URL or message text, only channels and counts", async () => {
		const { run, lines } = setup(fakeNotifications(), { yes: true, channels: ["alerts"] });
		await run();
		expect(lines.join("\n")).not.toMatch(/https?:/);
	});

	it("rejects a limit outside 1 to 1000 before reading anything", async () => {
		const fn = hider();
		for (const limit of [0, 1001, 2.5]) {
			const report = await setup(fakeNotifications(fn), { yes: true, limit }).run();
			expect(report).toMatchObject({ status: "fail", message: "--limit must be a whole number from 1 to 1000" });
		}
		expect(fn).not.toHaveBeenCalled();
	});

	it("fails when no provider can hide link previews", async () => {
		const report = await setup(without(), { yes: true }).run();
		expect(report.message).toMatch(/no `notifications` provider can hide link previews/);
	});

	it("fails when there is no notifications provider at all", async () => {
		const loaded = loadedFrom({ name: "demo", providers: {} });
		const loader = new PluginLoader(
			loaded.resolved,
			{ repoRoot: "/tmp/test" },
			vi.fn() as unknown as PluginImporter
		);
		const lines: string[] = [];
		const report = await runCleanupEmbeds({
			loaded,
			context: { repoRoot: "/tmp/test" },
			loader,
			print: (l) => lines.push(l),
			logger: fakeLogger(),
			yes: true,
		});
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/notifications/);
	});
});

describe("pickPreviewHider", () => {
	const capable = fakeNotifications();
	const other = fakeNotifications();
	Object.assign(other, { providerName: "slack" });

	it("takes the only provider that can", () => {
		expect(pickPreviewHider([without(), capable])).toBe(capable);
	});

	it("needs --provider when several can, and takes the one named", () => {
		expect(() => pickPreviewHider([capable, other])).toThrow(/pass --provider/);
		expect(pickPreviewHider([capable, other], "slack")).toBe(other);
	});
});
