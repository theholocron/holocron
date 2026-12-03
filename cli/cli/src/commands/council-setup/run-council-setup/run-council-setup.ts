/**
 * `holocron setup council` — installs the Council Obsidian plugin into a vault.
 *
 * It copies the built `main.js` and `manifest.json` of `apps/council` into
 * `<vault>/.obsidian/plugins/holocron-council/`. The vault is `--vault <folder>`, else the folder the configured `ideas`
 * provider reads (`Ideas.notesDir()`). It never makes a vault (a folder with no `.obsidian` is refused), never deletes
 * anything, never writes through a symbolic link and never builds Council: a missing build is a failing row that names
 * the command. A second run updates the files, and when they already match it changes nothing and says so. It writes,
 * so it asks first unless `--dry-run` or `--yes` (without a terminal it refuses instead). Turning the plugin on is the
 * one step it cannot do, so the run ends by naming it.
 */

import { join, resolve } from "node:path";

import { confirm } from "@inquirer/prompts";
import {
	type CheckRow,
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { assertPluginsResolvable, PluginLoader } from "../../../plugin/index.js";
import { resolveIdeasProvider } from "../../ideas-sync/resolve-ideas-provider/index.js";
import { realCouncilIo } from "../real-council-io/index.js";
import type { CouncilSetupReport, RunCouncilSetupInput } from "./run-council-setup.type.js";

/** The folder name Obsidian keeps the plugin in; it is the `id` in Council's `manifest.json`. */
const PLUGIN_ID = "holocron-council";

/** The files the plugin needs: the name in the vault, and where the build leaves it under the Council folder. */
const FILES = [
	{ name: "main.js", source: "dist/main.js" },
	{ name: "manifest.json", source: "manifest.json" },
] as const;

const BUILD_HINT = "run `pnpm --filter @theholocron/council build` first";

const row = (id: string, status: CheckRow["status"], detail: string): CheckRow => ({
	id,
	title: id,
	status,
	detail,
	problems: [],
});

/** A vault path as the person typed it: `~` is the home folder, and a relative path is taken from `base`. */
function expandVault(vault: string, home: string, base: string): string {
	if (vault === "~") return home;
	return resolve(base, vault.startsWith("~/") ? join(home, vault.slice(2)) : vault);
}

/**
 * Installs or updates the Council plugin in a vault. Prints its own rows and returns them.
 *
 * @param input - The config, the Council folder, the vault and the seams.
 */
export async function runCouncilSetup(input: RunCouncilSetupInput): Promise<CouncilSetupReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const io = input.io ?? realCouncilIo;
	const dryRun = Boolean(input.context.dryRun);
	const finish = (rows: CheckRow[], enable = false): CouncilSetupReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		if (enable && summary.fail === 0) {
			print("");
			print(
				`  ${style.header("One step is yours:")} in Obsidian open Settings, Community plugins, reload the list and turn on "Holocron Council"`
			);
		}
		return { status: summary.fail > 0 ? "fail" : "ok", rows };
	};
	print(style.header(`Holocron setup council${dryRun ? " (dry-run)" : ""}`));
	print("");

	let vault: string | undefined;
	if (input.vault !== undefined) {
		vault = expandVault(input.vault, io.home(), input.context.repoRoot);
	} else {
		const entry = resolveIdeasProvider(input.loaded.resolved, input.env);
		if (!entry) {
			return finish([
				row(
					"vault",
					"fail",
					'no vault: pass `--vault <folder>`, or set `providers.ideas` (`["obsidian", { vault }]`) or HOLOCRON_IDEAS_DIR'
				),
			]);
		}
		/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
		const reader =
			input.ideasLoader ??
			new PluginLoader({ ...input.loaded.resolved, providers: { ideas: entry } }, input.context);
		/* v8 ignore stop */
		await reader.load();
		assertPluginsResolvable(reader, "setup council");
		if (!reader.has("ideas")) {
			const failure = reader.loadFailures().find((f) => f.key === "ideas");
			return finish([
				row(
					"vault",
					"fail",
					`the \`ideas\` provider is not available${failure ? ` (${describeError(failure.error)})` : ""}`
				),
			]);
		}
		vault = reader.get("ideas").notesDir?.();
		if (vault === undefined) {
			return finish([row("vault", "fail", "the `ideas` provider names no folder: pass `--vault <folder>`")]);
		}
	}

	const obsidian = join(vault, ".obsidian");
	if (!io.isDirectory(vault)) return finish([row("vault", "fail", `${vault} is not a folder`)]);
	if (!io.isDirectory(obsidian)) {
		return finish([
			row(
				"vault",
				"fail",
				`${vault} has no .obsidian folder, so it is not an Obsidian vault (open it in Obsidian once)`
			),
		]);
	}

	const plugins = join(obsidian, "plugins");
	const target = join(plugins, PLUGIN_ID);
	const links = [plugins, target].filter((path) => io.kind(path) === "link");
	if (links.length > 0)
		return finish([row("vault", "fail", `${links[0]} is a symbolic link; it will not be written through`)]);
	const rows: CheckRow[] = [row("vault", "ok", vault)];

	const planned: Array<{ name: string; data: Uint8Array; state: "new" | "changed" | "unchanged" }> = [];
	for (const file of FILES) {
		const data = io.read(join(input.councilDir, file.source));
		if (!data) {
			rows.push(row(file.name, "fail", `${join(input.councilDir, file.source)} is missing: ${BUILD_HINT}`));
			continue;
		}
		const path = join(target, file.name);
		if (io.kind(path) === "link") {
			rows.push(row(file.name, "fail", `${path} is a symbolic link; it will not be written through`));
			continue;
		}
		const current = io.read(path);
		const same = current !== undefined && Buffer.from(current).equals(Buffer.from(data));
		planned.push({ name: file.name, data, state: current === undefined ? "new" : same ? "unchanged" : "changed" });
	}
	if (rows.some((r) => r.status === "fail")) return finish(rows);

	const pending = planned.filter((p) => p.state !== "unchanged");
	if (pending.length === 0) {
		for (const p of planned) rows.push(row(p.name, "ok", "unchanged"));
		rows.push(row("council", "ok", `already up to date in ${target}; nothing was changed`));
		return finish(rows, true);
	}
	if (dryRun) {
		for (const p of planned) {
			rows.push(
				row(
					p.name,
					"skip",
					p.state === "unchanged" ? "unchanged" : `would copy to ${join(target, p.name)} (${p.state})`
				)
			);
		}
		return finish(rows, true);
	}

	if (!input.yes) {
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		if (!interactive) {
			throw new NonInteractiveError(
				`\`setup council\` copies ${pending.length} file(s) into ${target}; pass --yes to run it without asking, or --dry-run to preview`
			);
		}
		const proceed = await (input.confirm ?? ((message) => confirm({ message, default: false })))(
			`Copy ${pending.map((p) => p.name).join(" and ")} into ${target}?`
		);
		if (!proceed) {
			print(`  ${style.skip("cancelled; nothing was changed")}`);
			return { status: "cancelled", rows: [] };
		}
	}

	try {
		io.mkdir(target);
	} catch (err) {
		rows.push(row("plugin folder", "fail", describeError(err)));
		return finish(rows);
	}
	for (const p of planned) {
		if (p.state === "unchanged") {
			rows.push(row(p.name, "ok", "unchanged"));
			continue;
		}
		try {
			io.write(join(target, p.name), p.data);
			rows.push(row(p.name, "ok", `${p.state === "new" ? "copied" : "updated"} in ${target}`));
		} catch (err) {
			rows.push(row(p.name, "fail", describeError(err)));
		}
	}
	return finish(rows, true);
}
