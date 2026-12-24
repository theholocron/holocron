import { afterEach, describe, expect, it, vi } from "vitest";

const releasedPackages = vi.hoisted(() => vi.fn());
const inquirerConfirm = vi.hoisted(() => vi.fn());
const releaseChanges = vi.hoisted(() => vi.fn((..._args: unknown[]) => [] as unknown[]));
vi.mock("../released-packages/index.js", () => ({ releasedPackages }));
vi.mock("../release-changes/index.js", () => ({ releaseChanges }));
vi.mock("@inquirer/prompts", () => ({ confirm: inquirerConfirm }));

import type { LoadedConfig } from "../../../config/index.js";
import type { Notifications, NotificationsPostedMessage, PluginLoader } from "../../../plugin/index.js";
import { releaseMarker } from "../release-marker/index.js";
import { runSyncReleases } from "./run-sync-releases.js";

const PACKAGES = [
	{ name: "@theholocron/cli", version: "5.0.0-alpha.577", distTag: "alpha" },
	{ name: "@theholocron/kyber", version: "5.0.0-alpha.577", distTag: "alpha" },
];
const LINES = [
	"- [@theholocron/cli 5.0.0-alpha.577](https://www.npmjs.com/package/@theholocron/cli/v/5.0.0-alpha.577)",
	"- [@theholocron/kyber 5.0.0-alpha.577](https://www.npmjs.com/package/@theholocron/kyber/v/5.0.0-alpha.577)",
];
const TAG = "v5.0.0-alpha.577";

function fakes(opts: { found?: NotificationsPostedMessage; thread?: string[]; methods?: boolean } = {}) {
	const full = {
		sendWithId: vi.fn(async () => ({ id: "m1", channelId: "c1" })),
		findMessage: vi.fn(async () => opts.found),
		startThread: vi.fn(async () => ({ id: "t1" })),
		postToThread: vi.fn(async () => {}),
		readThread: vi.fn(async () => opts.thread ?? []),
	};
	const notifications = {
		key: "notifications",
		providerName: "discord",
		send: async () => {},
		...(opts.methods === false ? {} : full),
	} as unknown as Notifications;
	const loader = {
		load: async () => {},
		loadFailures: () => [],
		loadedKeys: () => ["notifications"],
		has: (k: string) => k === "notifications",
		get: () => [notifications],
	} as unknown as PluginLoader;
	return { full, loader };
}

function run(f: ReturnType<typeof fakes>, over: Record<string, unknown> = {}) {
	const lines: string[] = [];
	const promise = runSyncReleases({
		loaded: { resolved: { name: "holocron" } } as unknown as LoadedConfig,
		context: { repoRoot: "/repo", org: "theholocron" },
		from: "aaa",
		to: "bbb",
		tag: TAG,
		yes: true,
		loader: f.loader,
		print: (l) => lines.push(l),
		...over,
	});
	return promise.then((report) => ({ report, lines: lines.join("\n") }));
}

afterEach(() => vi.restoreAllMocks());

/** Runs `body` with `process.stdin.isTTY` set, then puts it back. */
async function withTty<T>(isTTY: boolean, body: () => Promise<T>): Promise<T> {
	const before = Object.getOwnPropertyDescriptor(process.stdin, "isTTY");
	Object.defineProperty(process.stdin, "isTTY", { value: isTTY, configurable: true });
	try {
		return await body();
	} finally {
		if (before) Object.defineProperty(process.stdin, "isTTY", before);
		else delete (process.stdin as { isTTY?: boolean }).isTTY;
	}
}

describe("runSyncReleases", () => {
	it("posts one message with the marker, starts a thread and posts a line per package", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		const { report } = await run(f);
		expect(report.status).toBe("ok");
		expect(f.full.findMessage).toHaveBeenCalledWith("releases", releaseMarker(TAG));
		const message = (f.full.sendWithId.mock.calls[0] as unknown as [string, string])[1];
		expect(message.split("\n").at(-1)).toBe(releaseMarker(TAG));
		expect(message).toContain("<https://github.com/theholocron/holocron/releases/tag/");
		expect(f.full.sendWithId).toHaveBeenCalledWith("releases", message, { suppressEmbeds: false });
		expect(f.full.startThread).toHaveBeenCalledWith({ id: "m1", channelId: "c1" }, TAG);
		expect(f.full.postToThread).toHaveBeenCalledWith("t1", LINES);
	});

	it("puts what changed in the message, before the marker, and reads it from the range", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		releaseChanges.mockReturnValueOnce([{ subject: "feat(cli): add x", issues: [7] }]);
		const f = fakes();
		await run(f);
		const message = (f.full.sendWithId.mock.calls[0] as unknown as [string, string])[1];
		expect(message).toContain("- feat(cli): add x [#7](<https://github.com/theholocron/holocron/issues/7>)");
		expect(message.split("\n").at(-1)).toBe(releaseMarker(TAG));
		expect(releaseChanges).toHaveBeenLastCalledWith("/repo", "aaa", "bbb");
	});

	it("does not post or edit anything on a rerun, whatever the changes are", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		releaseChanges.mockReturnValueOnce([{ subject: "feat: new", issues: [] }]);
		const f = fakes({ found: { id: "m1", channelId: "c1", threadId: "t1" }, thread: [LINES.join("\n")] });
		await run(f);
		expect(f.full.sendWithId).not.toHaveBeenCalled();
	});

	it("posts nothing on a rerun that is in step", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes({ found: { id: "m1", channelId: "c1", threadId: "t1" }, thread: [LINES.join("\n")] });
		const { report, lines } = await run(f);
		expect(report.status).toBe("ok");
		expect(lines).toContain("in step");
		expect(f.full.sendWithId).not.toHaveBeenCalled();
		expect(f.full.startThread).not.toHaveBeenCalled();
		expect(f.full.postToThread).not.toHaveBeenCalled();
	});

	it("starts the thread when the message was posted but the run died before it", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes({ found: { id: "m1", channelId: "c1" } });
		await run(f);
		expect(f.full.sendWithId).not.toHaveBeenCalled();
		expect(f.full.startThread).toHaveBeenCalledWith({ id: "m1", channelId: "c1" }, TAG);
		expect(f.full.postToThread).toHaveBeenCalledWith("t1", LINES);
	});

	it("posts only the lines a thread lacks, and does not mistake a longer version for a posted one", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes({
			found: { id: "m1", channelId: "c1", threadId: "t1" },
			thread: [
				"- [@theholocron/cli 5.0.0-alpha.5770](https://www.npmjs.com/package/@theholocron/cli/v/5.0.0-alpha.5770)",
			],
		});
		await run(f);
		expect(f.full.startThread).not.toHaveBeenCalled();
		expect(f.full.postToThread).toHaveBeenCalledWith("t1", LINES);
		f.full.postToThread.mockClear();
		const g = fakes({ found: { id: "m1", channelId: "c1", threadId: "t1" }, thread: [LINES[0]!] });
		await run(g);
		expect(g.full.postToThread).toHaveBeenCalledWith("t1", [LINES[1]!]);
	});

	it("names the release by its two commits without a tag, and links nothing", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		await run(f, { tag: undefined, from: "1234567890", to: "abcdefghij" });
		const message = (f.full.sendWithId.mock.calls[0] as unknown as [string, string])[1];
		expect(message).toContain(releaseMarker("1234567..abcdefg"));
		expect(message).not.toContain("https://");
	});

	it("is a success that posts nothing when no package changed", async () => {
		releasedPackages.mockReturnValue([]);
		const f = fakes();
		const { report } = await run(f);
		expect(report.status).toBe("ok");
		expect(f.full.findMessage).not.toHaveBeenCalled();
	});

	it("prints the message and the lines on a dry run and posts nothing", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		const { report, lines } = await run(f, { context: { repoRoot: "/repo", dryRun: true } });
		expect(report.status).toBe("ok");
		expect(lines).toContain(releaseMarker(TAG));
		expect(lines).toContain(LINES[0]);
		expect(f.full.findMessage).not.toHaveBeenCalled();
		expect(f.full.sendWithId).not.toHaveBeenCalled();
	});

	it("fails with a clear row when the provider cannot start a thread", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes({ methods: false });
		const { report, lines } = await run(f);
		expect(report.status).toBe("fail");
		expect(lines).toContain("cannot start a thread");
	});

	it("fails when a post fails, and a rerun can finish it", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		f.full.startThread.mockRejectedValueOnce(new Error("Missing Permissions"));
		const { report, lines } = await run(f);
		expect(report.status).toBe("fail");
		expect(lines).toContain("Missing Permissions");
		expect(report.posted?.message).toBe(true);
	});

	it("fails when the commits are not known", async () => {
		releasedPackages.mockImplementation(() => {
			throw new Error("`zzz` is not a commit of this repository");
		});
		const { report } = await run(fakes());
		expect(report.status).toBe("fail");
	});

	it("names the release by its commits when there is no tag, and with no from reads everything", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const first = fakes();
		await run(first, { tag: undefined, from: undefined, to: "bbbbbbbbbb" });
		expect(releasedPackages).toHaveBeenLastCalledWith("/repo", undefined, "bbbbbbbbbb");
		expect(first.full.findMessage).toHaveBeenCalledWith("releases", releaseMarker("start..bbbbbbb"));
		const later = fakes();
		await run(later, { tag: undefined, from: "aaaaaaaaaa", to: "bbbbbbbbbb" });
		expect(later.full.findMessage).toHaveBeenCalledWith("releases", releaseMarker("aaaaaaa..bbbbbbb"));
	});

	it("prints through console.log when no printer is given", async () => {
		releasedPackages.mockImplementation(() => {
			throw new Error("bad commit");
		});
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		const f = fakes();
		const report = await runSyncReleases({
			loaded: { resolved: { name: "holocron" } } as unknown as LoadedConfig,
			context: { repoRoot: "/repo", org: "theholocron" },
			to: "bbb",
			yes: true,
			loader: f.loader,
		});
		expect(report.status).toBe("fail");
		expect(log).toHaveBeenCalled();
		expect(String(log.mock.calls[0]?.[0])).toContain("bad commit");
	});

	it("refuses without --yes when stdin is not a terminal and no answer is injected", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		await withTty(false, async () => {
			await expect(run(f, { yes: false })).rejects.toThrow(/--yes/);
		});
		expect(f.full.sendWithId).not.toHaveBeenCalled();
	});

	it("asks through the prompt library on a terminal and posts on yes", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		inquirerConfirm.mockResolvedValue(true);
		const f = fakes();
		const { report } = await withTty(true, () => run(f, { yes: false }));
		expect(report.status).toBe("ok");
		expect(inquirerConfirm).toHaveBeenCalledWith(
			expect.objectContaining({ message: expect.stringContaining("Announce"), default: false })
		);
		expect(f.full.sendWithId).toHaveBeenCalled();
	});

	it("posts after an injected yes", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		const { report } = await run(f, { yes: false, interactive: true, confirm: async () => true });
		expect(report.status).toBe("ok");
		expect(f.full.postToThread).toHaveBeenCalledWith("t1", LINES);
	});

	it("asks first, cancels on no, and refuses without a terminal or --yes", async () => {
		releasedPackages.mockReturnValue(PACKAGES);
		const f = fakes();
		const no = await run(f, { yes: false, interactive: true, confirm: async () => false });
		expect(no.report.status).toBe("cancelled");
		expect(f.full.sendWithId).not.toHaveBeenCalled();
		await expect(run(f, { yes: false, interactive: false })).rejects.toThrow(/--yes/);
	});
});
