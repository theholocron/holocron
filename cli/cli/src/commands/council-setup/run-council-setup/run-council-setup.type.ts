import type { CheckRow } from "@theholocron/kyber/ui";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runCouncilSetup} reads and writes on disk, so a test can supply it without a vault. */
export interface CouncilIo {
	/** The home folder, for a `~` in a vault path. */
	home(): string;
	/** Whether the path is a folder (a link to one counts). */
	isDirectory(path: string): boolean;
	/** What the path itself is, not what a link points at: `link` for a symbolic link, `missing` when nothing is there. */
	kind(path: string): "directory" | "file" | "link" | "missing";
	/** A file's bytes, or `undefined` when it cannot be read. */
	read(path: string): Uint8Array | undefined;
	/** Makes a folder and the folders above it. */
	mkdir(path: string): void;
	/** Writes a file. Throws when it cannot be written. */
	write(path: string, data: Uint8Array): void;
}

/** What {@link runCouncilSetup} needs. */
export interface RunCouncilSetupInput {
	/** The repo's config, which names the `ideas` provider whose folder is the default vault. */
	loaded: LoadedConfig;
	/** The runtime context; `dryRun` lists the copies and writes nothing. */
	context: RuntimeContext;
	/** The Council app's folder in this workspace (`apps/council`), where the build output sits. */
	councilDir: string;
	/** The vault folder from `--vault`; the configured ideas vault when it is left out. */
	vault?: string;
	/** Copy without asking. */
	yes?: boolean;
	/** The disk. Defaults to the real one. */
	io?: CouncilIo;
	/** Variables for `HOLOCRON_IDEAS_DIR`, when the config names no provider. Defaults to `process.env`. */
	env?: Record<string, string | undefined>;
	/** Loads the `ideas` provider alone, to learn its folder. Defaults to a loader over the config's `ideas` entry. */
	ideasLoader?: PluginLoader;
	/** Whether a terminal can be asked. Defaults to whether stdin is one. */
	interactive?: boolean;
	/** Asks the yes/no question. Defaults to an inquirer prompt. */
	confirm?: (message: string) => Promise<boolean>;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** How a `setup council` run went. */
export interface CouncilSetupReport {
	/** `fail` if a row failed, `cancelled` when the person said no, otherwise `ok`. */
	status: "ok" | "fail" | "cancelled";
	/** One row per check or file. */
	rows: CheckRow[];
}
