import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

const inquirerConfirm = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", () => ({ confirm: inquirerConfirm }));

import { NonInteractiveError } from "@theholocron/kyber/ui";

import type { Ideas } from "../../../plugin/index.js";
import { fakeLoader, loadedWith } from "../../migrate/migrate.testing.js";
import { runCouncilSetup } from "./run-council-setup.js";
import type { CouncilIo, RunCouncilSetupInput } from "./run-council-setup.type.js";

const COUNCIL = "/ws/apps/council";
const VAULT = "/vault";
const TARGET = "/vault/.obsidian/plugins/holocron-council";
const enc = (text: string) => new TextEncoder().encode(text);

/** An in-memory disk: `files` are bytes by path, `dirs` are folders, `links` are symbolic links. */
function memoryIo(
	files: Record<string, string>,
	extra: { dirs?: string[]; links?: string[]; failWrite?: string; failMkdir?: boolean } = {}
) {
	const disk = new Map<string, Uint8Array>(Object.entries(files).map(([k, v]) => [k, enc(v)]));
	const dirs = new Set(extra.dirs ?? [VAULT, `${VAULT}/.obsidian`]);
	const links = new Set(extra.links ?? []);
	const writes: string[] = [];
	const mkdirs: string[] = [];
	const io: CouncilIo = {
		home: () => "/home/leia",
		isDirectory: (path) => dirs.has(path),
		kind: (path) => (links.has(path) ? "link" : disk.has(path) ? "file" : dirs.has(path) ? "directory" : "missing"),
		read: (path) => disk.get(path),
		mkdir: (path) => {
			if (extra.failMkdir) throw new Error("read-only file system");
			mkdirs.push(path);
		},
		write: (path, data) => {
			if (path.endsWith(extra.failWrite ?? "\0")) throw new Error("disk full");
			writes.push(path);
			disk.set(path, data);
		},
	};
	return { io, disk, writes, mkdirs };
}

const BUILD = { [`${COUNCIL}/dist/main.js`]: "main-v2", [`${COUNCIL}/manifest.json`]: "{}" };
const ideasEntry = {
	cardinality: "single" as const,
	tuple: { provider: "obsidian", packageName: "@theholocron/holocron-plugin-obsidian", options: {} },
};

async function run(over: Partial<RunCouncilSetupInput> = {}) {
	const lines: string[] = [];
	const report = await runCouncilSetup({
		loaded: loadedWith(),
		context: { repoRoot: "/work" },
		councilDir: COUNCIL,
		vault: VAULT,
		yes: true,
		env: {},
		print: (l) => lines.push(stripVTControlCharacters(l)),
		...over,
	});
	return { report, text: lines.join("\n") };
}

const configured = (notesDir?: () => string | undefined) => ({
	loaded: { ...loadedWith(), resolved: { ...loadedWith().resolved, providers: { ideas: ideasEntry } } },
	vault: undefined,
	ideasLoader: fakeLoader({ ideas: { key: "ideas", ...(notesDir ? { notesDir } : {}) } as unknown as Ideas }),
});

describe("runCouncilSetup", () => {
	it("copies both files into the plugin folder and names the step it cannot do", async () => {
		const { io, disk, writes, mkdirs } = memoryIo(BUILD);
		const { report, text } = await run({ io });
		expect(report.status).toBe("ok");
		expect(mkdirs).toEqual([TARGET]);
		expect(writes).toEqual([`${TARGET}/main.js`, `${TARGET}/manifest.json`]);
		expect(new TextDecoder().decode(disk.get(`${TARGET}/main.js`))).toBe("main-v2");
		expect(text).toContain("copied in");
		expect(text).toContain("Community plugins");
	});

	it("updates a file that differs and leaves one that matches", async () => {
		const { io, writes } = memoryIo({
			...BUILD,
			[`${TARGET}/main.js`]: "main-v1",
			[`${TARGET}/manifest.json`]: "{}",
		});
		const { text } = await run({ io });
		expect(writes).toEqual([`${TARGET}/main.js`]);
		expect(text).toContain("updated in");
		expect(text).toContain("unchanged");
	});

	it("changes nothing and says so when the files already match", async () => {
		const { io, writes, mkdirs } = memoryIo({
			...BUILD,
			[`${TARGET}/main.js`]: "main-v2",
			[`${TARGET}/manifest.json`]: "{}",
		});
		const { report, text } = await run({ io, yes: false, interactive: false });
		expect(report.status).toBe("ok");
		expect(writes).toEqual([]);
		expect(mkdirs).toEqual([]);
		expect(text).toContain("nothing was changed");
		expect(text).toContain("Community plugins");
	});

	it("lists what would be copied on a dry run and writes nothing", async () => {
		const { io, writes } = memoryIo({ ...BUILD, [`${TARGET}/manifest.json`]: "{}" });
		const { report, text } = await run({ io, context: { repoRoot: "/work", dryRun: true }, yes: false });
		expect(report.status).toBe("ok");
		expect(writes).toEqual([]);
		expect(text).toContain("(dry-run)");
		expect(text).toContain(`would copy to ${TARGET}/main.js (new)`);
		expect(text).toContain("unchanged");
	});

	it("asks first, and does nothing when the answer is no", async () => {
		const { io, writes } = memoryIo(BUILD);
		const confirm = vi.fn(async () => false);
		const { report, text } = await run({ io, yes: false, interactive: true, confirm });
		expect(report).toEqual({ status: "cancelled", rows: [] });
		expect(confirm).toHaveBeenCalledWith(`Copy main.js and manifest.json into ${TARGET}?`);
		expect(writes).toEqual([]);
		expect(text).toContain("cancelled");
	});

	it("goes on after a yes", async () => {
		const { io, writes } = memoryIo(BUILD);
		await run({ io, yes: false, interactive: true, confirm: async () => true });
		expect(writes).toHaveLength(2);
	});

	it("asks through inquirer when no confirm is injected", async () => {
		const { io, writes } = memoryIo(BUILD);
		inquirerConfirm.mockResolvedValueOnce(true);
		await run({ io, yes: false, interactive: true });
		expect(inquirerConfirm).toHaveBeenCalledWith(expect.objectContaining({ default: false }));
		expect(writes).toHaveLength(2);
	});

	it("refuses with no terminal and no --yes", async () => {
		const { io } = memoryIo(BUILD);
		await expect(run({ io, yes: false, interactive: false })).rejects.toBeInstanceOf(NonInteractiveError);
	});

	it("reads whether a terminal is there from stdin when none is said", async () => {
		const { io } = memoryIo(BUILD);
		const tty = process.stdin.isTTY;
		process.stdin.isTTY = false;
		try {
			await expect(run({ io, yes: false })).rejects.toBeInstanceOf(NonInteractiveError);
		} finally {
			process.stdin.isTTY = tty;
		}
	});

	it("fails and names the build command when the build output is missing", async () => {
		const { io, writes } = memoryIo({ [`${COUNCIL}/manifest.json`]: "{}" });
		const { report, text } = await run({ io });
		expect(report.status).toBe("fail");
		expect(text).toContain("pnpm --filter @theholocron/council build");
		expect(writes).toEqual([]);
	});

	it("refuses a path that is not a folder", async () => {
		const { io } = memoryIo(BUILD, { dirs: [] });
		const { report, text } = await run({ io });
		expect(report.status).toBe("fail");
		expect(text).toContain("/vault is not a folder");
	});

	it("reads the real disk when no io is given", async () => {
		const { report, text } = await run({ vault: "/no/such/vault-for-council-test" });
		expect(report.status).toBe("fail");
		expect(text).toContain("is not a folder");
	});

	it("refuses a folder with no .obsidian, and never makes one", async () => {
		const { io, mkdirs } = memoryIo(BUILD, { dirs: [VAULT] });
		const { report, text } = await run({ io });
		expect(report.status).toBe("fail");
		expect(text).toContain("has no .obsidian folder");
		expect(mkdirs).toEqual([]);
	});

	it("refuses a symbolic link for the plugins folder, the plugin folder and a file", async () => {
		for (const link of [`${VAULT}/.obsidian/plugins`, TARGET]) {
			const { io, writes } = memoryIo(BUILD, { links: [link] });
			const { report, text } = await run({ io });
			expect(report.status).toBe("fail");
			expect(text).toContain("symbolic link");
			expect(writes).toEqual([]);
		}
		const { io, writes } = memoryIo(BUILD, { links: [`${TARGET}/main.js`] });
		const { report, text } = await run({ io });
		expect(report.status).toBe("fail");
		expect(text).toContain(`${TARGET}/main.js is a symbolic link`);
		expect(writes).toEqual([]);
	});

	it("reports a folder that cannot be made and a file that cannot be written", async () => {
		const noFolder = await run({ io: memoryIo(BUILD, { failMkdir: true }).io });
		expect(noFolder.report.status).toBe("fail");
		expect(noFolder.text).toContain("read-only file system");
		const partial = memoryIo(BUILD, { failWrite: "manifest.json" });
		const { report, text } = await run({ io: partial.io });
		expect(report.status).toBe("fail");
		expect(text).toContain("disk full");
		expect(partial.writes).toEqual([`${TARGET}/main.js`]);
		expect(text).not.toContain("Community plugins");
	});

	it("expands ~ and takes a relative vault from the folder the command ran in", async () => {
		const home = memoryIo(BUILD, { dirs: ["/home/leia/Vault", "/home/leia/Vault/.obsidian"] });
		expect((await run({ io: home.io, vault: "~/Vault" })).report.status).toBe("ok");
		expect(home.writes[0]).toBe("/home/leia/Vault/.obsidian/plugins/holocron-council/main.js");
		const bare = memoryIo(BUILD, { dirs: ["/home/leia", "/home/leia/.obsidian"] });
		expect((await run({ io: bare.io, vault: "~" })).report.status).toBe("ok");
		const rel = memoryIo(BUILD, { dirs: ["/work/v", "/work/v/.obsidian"] });
		expect((await run({ io: rel.io, vault: "v" })).report.status).toBe("ok");
		expect(rel.writes[0]).toBe("/work/v/.obsidian/plugins/holocron-council/main.js");
	});

	describe("with the configured ideas vault", () => {
		it("uses the folder the ideas provider names", async () => {
			const { io, writes } = memoryIo(BUILD);
			const { report } = await run({ io, ...configured(() => VAULT) });
			expect(report.status).toBe("ok");
			expect(writes).toHaveLength(2);
		});

		it("fails when nothing names a vault", async () => {
			const { io } = memoryIo(BUILD);
			const { report } = await run({ io });
			const noVault = await run({ io, vault: undefined });
			expect(report.status).toBe("ok");
			expect(noVault.report.status).toBe("fail");
			expect(noVault.text).toContain("pass `--vault <folder>`");
		});

		it("fails when the provider names no folder, or has no way to say", async () => {
			const { io } = memoryIo(BUILD);
			const none = await run({ io, ...configured(() => undefined) });
			expect(none.report.status).toBe("fail");
			expect(none.text).toContain("names no folder");
			const noMethod = await run({ io, ...configured() });
			expect(noMethod.report.status).toBe("fail");
		});

		it("fails and says why when the provider is not available", async () => {
			const { io } = memoryIo(BUILD);
			const base = configured();
			const withReason = await run({ io, ...base, ideasLoader: fakeLoader({}, { ideas: "cannot load" }) });
			expect(withReason.text).toContain("not available (cannot load)");
			const without = await run({ io, ...base, ideasLoader: fakeLoader({}) });
			expect(without.report.status).toBe("fail");
			expect(without.text).toContain("not available");
		});
	});
});
