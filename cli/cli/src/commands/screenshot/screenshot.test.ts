import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import type { PluginLoader } from "../../plugin/index.js";
import type { ScreenshotDriver, ScreenshotSession } from "../../screenshot/capture-screenshots/index.js";
import { SCREENSHOT_BLOCK_END, SCREENSHOT_BLOCK_START } from "../../screenshot/screenshot-block/index.js";
import { runScreenshot } from "./screenshot.js";
import type { RunScreenshotInput, ScreenshotFiles } from "./screenshot.type.js";

const FILE = "apps/web/app/login/login.screenshot.png";
const AUTH_FILE = "apps/web/src/favorites.screenshot.png";
const PNG = new Uint8Array([1, 2, 3]);

const loaded = (over: Record<string, unknown> | null = {}): LoadedConfig => ({
	resolved: resolveConfig({
		name: "demo",
		providers: {},
		...(over === null
			? {}
			: {
					screenshots: {
						apps: {
							web: {
								user: "user_1",
								pages: [
									{ file: FILE, path: "/login" },
									{ file: AUTH_FILE, path: "/favorites", auth: true },
								],
							},
						},
					},
					...over,
				}),
	} as Parameters<typeof resolveConfig>[0]),
	filepath: "/tmp/test/holocron.config.ts",
});

function session(over: Partial<ScreenshotSession> = {}): ScreenshotSession {
	return {
		goto: vi.fn(async () => {}),
		waitForPathChange: vi.fn(async () => true),
		redactedCount: vi.fn(async () => 1),
		screenshot: vi.fn(async () => PNG),
		close: vi.fn(async () => {}),
		...over,
	};
}

function driverOf(s: ScreenshotSession): ScreenshotDriver {
	return { open: vi.fn(async () => s), close: vi.fn(async () => {}) };
}

function fileStore(held: Record<string, Uint8Array> = {}) {
	const written: Record<string, Uint8Array> = {};
	const files: ScreenshotFiles = {
		read: async (p) => held[p],
		write: async (p, d) => void (written[p] = d),
	};
	return { files, written };
}

const authProvider = {
	providerName: "clerk",
	createSignInToken: vi.fn(async () => ({ id: "sit_1", token: "t", queryParam: "__clerk_ticket" })),
	revokeSignInToken: vi.fn(async () => {}),
};

function loaderOf(parts: Record<string, unknown>, has = Object.keys(parts)) {
	return {
		load: async () => undefined,
		loadedKeys: () => has,
		loadFailures: () => [],
		has: (k: string) => has.includes(k),
		get: (k: string) => parts[k],
	} as unknown as PluginLoader;
}

async function run(input: Partial<RunScreenshotInput> = {}) {
	const lines: string[] = [];
	const report = await runScreenshot({
		loaded: loaded(),
		context: { repoRoot: "/r", dryRun: false },
		loader: loaderOf({ auth: authProvider }),
		print: (l) => lines.push(l),
		logger: fakeLogger(),
		createDriver: async () => driverOf(session()),
		files: fileStore().files,
		...input,
	});
	return { report, text: lines.join("\n") };
}

describe("runScreenshot: capture", () => {
	it("refuses a repository with no screenshots block, and an app it does not have", async () => {
		const none = await run({ loaded: loaded(null) });
		expect(none.report.status).toBe("fail");
		expect(none.text).toMatch(/no `screenshots` block/);
		const bad = await run({ app: "native" });
		expect(bad.report.status).toBe("fail");
		expect(bad.text).toMatch(/no app "native"/);
	});

	it("writes a picture that is new or changed and leaves an identical one, naming the next step", async () => {
		const { files, written } = fileStore({ [FILE]: new Uint8Array([9]), [AUTH_FILE]: PNG });
		const { report, text } = await run({ files });
		expect(report.status).toBe("ok");
		expect(report.pages).toEqual([
			{ file: FILE, outcome: "written" },
			{ file: AUTH_FILE, outcome: "unchanged" },
		]);
		expect(Object.keys(written)).toEqual([FILE]);
		expect(text).toContain("✓ /login");
		expect(text).toContain("= /favorites");
		expect(text).toContain("1 redacted");
		expect(text).toMatch(/Commit and push.*--body/);
	});

	it("says a cause shared by several pages once, and keeps each page's own message in the report", async () => {
		const two = loaded({
			screenshots: {
				apps: {
					web: {
						user: "user_1",
						pages: [
							{ file: "a/one.screenshot.png", path: "/one", auth: true },
							{ file: "a/two.screenshot.png", path: "/two", auth: true },
						],
					},
				},
			},
		});
		const broken = {
			providerName: "clerk",
			createSignInToken: vi.fn(async () => {
				throw new Error("no Clerk secret key found");
			}),
		};
		const { report, text } = await run({ loaded: two, loader: loaderOf({ auth: broken }) });
		expect(text.match(/no Clerk secret key found/g)).toHaveLength(1);
		expect(text).toContain("✗ /two (a/two.screenshot.png): same reason as above");
		expect(report.pages.map((p) => p.message)).toEqual(["no Clerk secret key found", "no Clerk secret key found"]);
	});

	it("prints no next step when nothing was written", async () => {
		const { files } = fileStore({ [FILE]: PNG, [AUTH_FILE]: PNG });
		expect((await run({ files })).text).not.toMatch(/Commit and push/);
	});

	it("writes nothing on --dry-run and says what it would write", async () => {
		const { files, written } = fileStore();
		const { report, text } = await run({ files, context: { repoRoot: "/r", dryRun: true } });
		expect(report.status).toBe("dry-run");
		expect(written).toEqual({});
		expect(text).toContain("would write");
	});

	it("with --check writes nothing and fails on a stale picture, passing when all are current", async () => {
		const stale = fileStore({ [FILE]: PNG });
		const failing = await run({ check: true, files: stale.files });
		expect(failing.report.status).toBe("fail");
		expect(failing.report.message).toMatch(/stale/);
		expect(stale.written).toEqual({});
		expect(failing.text).toContain("stale");
		const current = fileStore({ [FILE]: PNG, [AUTH_FILE]: PNG });
		expect((await run({ check: true, files: current.files })).report.status).toBe("ok");
	});

	it("fails when a page cannot be captured, and still closes the browser", async () => {
		const s = session({
			goto: vi.fn(async () => {
				throw new Error("refused");
			}),
		});
		const driver = driverOf(s);
		const { report, text } = await run({ createDriver: async () => driver });
		expect(report.status).toBe("fail");
		expect(report.pages[0]).toMatchObject({ outcome: "failed", message: "refused" });
		expect(text).toContain("✗ /login");
		expect(driver.close).toHaveBeenCalledOnce();
	});

	it("fails when the browser cannot be opened, naming Playwright", async () => {
		const { report, text } = await run({
			createDriver: async () => {
				throw new Error("Playwright is not installed in this repository");
			},
		});
		expect(report.status).toBe("fail");
		expect(text).toMatch(/Playwright is not installed/);
	});

	it("needs an auth provider for a page that signs in, one that makes tickets, and loads none for public pages", async () => {
		const missing = await run({ loader: loaderOf({}, []) });
		expect(missing.text).toMatch(/`auth` provider must be configured/);
		const noTicket = await run({ loader: loaderOf({ auth: { providerName: "other" } }) });
		expect(noTicket.text).toMatch(/cannot make a sign-in ticket/);

		const publicOnly = loaded({
			screenshots: { apps: { web: { pages: [{ file: FILE, path: "/login" }] } } },
		});
		const load = vi.fn(async () => undefined);
		const loader = { ...loaderOf({}, []), load } as unknown as PluginLoader;
		expect((await run({ loaded: publicOnly, loader })).report.status).toBe("ok");
		expect(load).not.toHaveBeenCalled();
	});

	it("signs in through the auth provider for a signed-in page", async () => {
		const s = session();
		await run({ createDriver: async () => driverOf(s) });
		expect(authProvider.createSignInToken).toHaveBeenCalledWith({ userId: "user_1", expiresInSeconds: 120 });
	});
});

describe("runScreenshot: defaults and flags", () => {
	it("opens every app at --base-url", async () => {
		const s = session();
		await run({ baseUrl: "http://localhost:4000/", createDriver: async () => driverOf(s) });
		expect(s.goto).toHaveBeenCalledWith("http://localhost:4000/login");
	});

	it("writes the pictures to the disk under the repository root, making the folders", async () => {
		const root = await mkdtemp(join(tmpdir(), "shot-run-"));
		const { report } = await run({
			context: { repoRoot: root, dryRun: false },
			files: undefined,
		});
		expect(report.status).toBe("ok");
		expect(Array.from(await readFile(join(root, FILE)))).toEqual([1, 2, 3]);
		// A second run finds the file on disk and leaves it.
		const again = await run({ context: { repoRoot: root, dryRun: false }, files: undefined });
		expect(again.report.pages.map((p) => p.outcome)).toEqual(["unchanged", "unchanged"]);
	});

	it("loads Playwright from the repository by default, and fails naming how to add it", async () => {
		const root = await mkdtemp(join(tmpdir(), "shot-pw-"));
		const { report, text } = await run({
			context: { repoRoot: root, dryRun: false },
			createDriver: undefined,
		});
		expect(report.status).toBe("fail");
		expect(text).toMatch(/pnpm add -D playwright/);
	});

	it("shows no redaction count for a page with nothing marked", async () => {
		const s = session({ redactedCount: vi.fn(async () => 0) });
		const { text } = await run({ createDriver: async () => driverOf(s) });
		expect(text).not.toContain("redacted");
	});
});

describe("runScreenshot: --body", () => {
	const HEAD = "head111";
	const BASE = "base000";

	type Pr = { number: number; branch: string; body?: string };
	function setup(
		over: {
			status?: string;
			blobs?: Record<string, string | undefined>;
			prs?: Pr[];
			pushed?: boolean;
			remote?: string;
			source?: Record<string, unknown>;
		} = {}
	) {
		const update = vi.fn(async () => ({}));
		const source = {
			providerName: "github",
			listPullRequests: vi.fn(async () => over.prs ?? [{ number: 5, branch: "feat/x", body: "Why\n" }]),
			updatePullRequest: update,
			...over.source,
		};
		const blobs: Record<string, string | undefined> = {
			[`${HEAD}:${FILE}`]: "b1",
			[`${HEAD}:${AUTH_FILE}`]: "b2",
			[`${BASE}:${FILE}`]: "b0",
			[`${BASE}:${AUTH_FILE}`]: "b2",
			...over.blobs,
		};
		const git = vi.fn((args: readonly string[]): string => {
			const [cmd, a1] = args;
			if (cmd === "status") return over.status ?? "";
			if (cmd === "rev-parse" && a1 === "HEAD") return HEAD;
			if (cmd === "rev-parse" && a1 === "--abbrev-ref") return "feat/x";
			if (cmd === "rev-parse") {
				const found = blobs[String(a1)];
				if (found === undefined) throw new Error("unknown revision");
				return found;
			}
			if (cmd === "merge-base") return BASE;
			if (cmd === "remote") return over.remote ?? "git@github.com:rando-id/rando.id.git";
			if (cmd === "branch") return over.pushed === false ? "" : "origin/feat/x";
			throw new Error(`unexpected git ${args.join(" ")}`);
		});
		return { git, update, source, loader: loaderOf({ source }) };
	}

	it("puts the changed pictures into the body, links the head commit and keeps the author's text", async () => {
		const s = setup();
		const { report, text } = await run({ body: true, git: s.git, loader: s.loader });
		expect(report.status).toBe("ok");
		const [number, patch] = s.update.mock.calls[0] as unknown as [number, { body: string }];
		expect(number).toBe(5);
		expect(patch.body.startsWith("Why\n\n")).toBe(true);
		expect(patch.body).toContain(SCREENSHOT_BLOCK_START);
		expect(patch.body).toContain(SCREENSHOT_BLOCK_END);
		expect(patch.body).toContain(
			"https://github.com/rando-id/rando.id/blob/head111/apps/web/app/login/login.screenshot.png?raw=true"
		);
		expect(patch.body).not.toContain("blob/base000");
		expect(text).toContain("## Screenshots (1 changed, 1 unchanged)");
		expect(text).toContain("pull request #5's body has the screenshots");
	});

	it("adds the before column from the base commit with --show-before", async () => {
		const s = setup();
		await run({ body: true, showBefore: true, git: s.git, loader: s.loader });
		const [, patch] = s.update.mock.calls[0] as unknown as [number, { body: string }];
		expect(patch.body).toContain("| Page | Before | After |");
		expect(patch.body).toContain("blob/base000/apps/web/app/login/login.screenshot.png");
	});

	it("marks a picture that has no file at the base commit as new", async () => {
		const s = setup({ blobs: { [`${BASE}:${FILE}`]: undefined } });
		await run({ body: true, showBefore: true, git: s.git, loader: s.loader });
		const [, patch] = s.update.mock.calls[0] as unknown as [number, { body: string }];
		expect(patch.body).toContain("_new_");
	});

	it("changes nothing when the body already has this block, and not on --dry-run", async () => {
		const s = setup();
		await run({ body: true, git: s.git, loader: s.loader });
		const [, first] = s.update.mock.calls[0] as unknown as [number, { body: string }];
		const again = setup({ prs: [{ number: 5, branch: "feat/x", body: first.body }] });
		const second = await run({ body: true, git: again.git, loader: again.loader });
		expect(second.text).toContain("already has this block");
		expect(again.update).not.toHaveBeenCalled();

		const dry = setup();
		const out = await run({
			body: true,
			git: dry.git,
			loader: dry.loader,
			context: { repoRoot: "/r", dryRun: true },
		});
		expect(out.report.status).toBe("dry-run");
		expect(out.text).toContain("body is not changed");
		expect(dry.update).not.toHaveBeenCalled();
	});

	it("says when the branch is not pushed, and treats a missing body as empty", async () => {
		const s = setup({ pushed: false, prs: [{ number: 5, branch: "feat/x" }] });
		const { text } = await run({ body: true, git: s.git, loader: s.loader });
		expect(text).toMatch(/not pushed yet/);
		expect(s.update).toHaveBeenCalledOnce();
	});

	it.each([
		[
			"a screenshot has uncommitted changes",
			{ status: " M apps/web/app/login/login.screenshot.png" },
			/uncommitted/,
		],
		["a picture is not committed", { blobs: { [`${HEAD}:${FILE}`]: undefined } }, /is not committed/],
		["no pull request for the branch", { prs: [{ number: 9, branch: "other" }] }, /no open pull request/],
		["an origin that is not a repository address", { remote: "/some/local/path" }, /`origin` remote/],
		["a source that cannot update", { source: { updatePullRequest: undefined } }, /cannot list or update/],
	])("fails on %s", async (_name, over, message) => {
		const s = setup(over as Parameters<typeof setup>[0]);
		const { report, text } = await run({ body: true, git: s.git, loader: s.loader });
		expect(report.status).toBe("fail");
		expect(text).toMatch(message);
		expect(s.update).not.toHaveBeenCalled();
	});

	it("reports a failing call as a fail, not a crash", async () => {
		const s = setup({
			source: {
				listPullRequests: vi.fn(async () => {
					throw new Error("403 forbidden");
				}),
			},
		});
		const { report, text } = await run({ body: true, git: s.git, loader: s.loader });
		expect(report.status).toBe("fail");
		expect(text).toContain("403 forbidden");
	});

	it("on --dry-run with the block already current, reports it and writes nothing", async () => {
		const first = setup();
		await run({ body: true, git: first.git, loader: first.loader });
		const [, patch] = first.update.mock.calls[0] as unknown as [number, { body: string }];
		const again = setup({ prs: [{ number: 5, branch: "feat/x", body: patch.body }] });
		const { report, text } = await run({
			body: true,
			git: again.git,
			loader: again.loader,
			context: { repoRoot: "/r", dryRun: true },
		});
		expect(report.status).toBe("dry-run");
		expect(text).toContain("already has this block");
		expect(again.update).not.toHaveBeenCalled();
	});

	it("runs git in the repository root by default, and fails where there is no repository", async () => {
		const root = await mkdtemp(join(tmpdir(), "shot-git-"));
		const { report } = await run({ body: true, git: undefined, context: { repoRoot: root, dryRun: false } });
		expect(report.status).toBe("fail");
	});
});
