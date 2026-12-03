import { describe, expect, it } from "vitest";

import type { IdeasDirEntry, IdeasIo } from "./ideas-io.type.js";
import { vaultName } from "./vault-name.js";

/** A disk where only the listed folders exist, each with the entries given. */
function io(folders: Record<string, IdeasDirEntry[]>, home = "/home/leia"): IdeasIo {
	return { readDir: (path) => folders[path], read: () => undefined, write: () => {}, home: () => home };
}

const obsidian: IdeasDirEntry = { name: ".obsidian", directory: true };

describe("vaultName", () => {
	it("is the configured vault, without touching the disk", () => {
		const disk = io({});
		disk.readDir = () => {
			throw new Error("not read");
		};
		expect(vaultName(disk, "/anywhere", "The Holocron")).toBe("The Holocron");
	});

	it("is the name of the notes folder when it holds .obsidian", () => {
		expect(vaultName(io({ "/Users/leia/Vaults/Holocron": [obsidian] }), "/Users/leia/Vaults/Holocron")).toBe(
			"Holocron"
		);
	});

	it("is the name of the nearest folder above the notes folder that holds .obsidian", () => {
		const disk = io({ "/v/Holocron/ideas/inbox": [], "/v/Holocron/ideas": [], "/v/Holocron": [obsidian] });
		expect(vaultName(disk, "/v/Holocron/ideas/inbox")).toBe("Holocron");
	});

	it("ignores a file named .obsidian and a folder that cannot be read", () => {
		const disk = io({ "/v/a": [{ name: ".obsidian", directory: false }] });
		expect(vaultName(disk, "/v/a")).toBeUndefined();
	});

	it("is undefined when no folder up to the root holds .obsidian", () => {
		expect(vaultName(io({ "/v": [], "/": [] }), "/v")).toBeUndefined();
	});

	it("never names the home folder", () => {
		expect(vaultName(io({ "/home/leia": [obsidian] }), "/home/leia")).toBeUndefined();
	});
});
