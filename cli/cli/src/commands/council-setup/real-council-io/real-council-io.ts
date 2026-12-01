import { lstatSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";

import type { CouncilIo } from "../run-council-setup/index.js";

/** {@link CouncilIo} over the real disk. */
export const realCouncilIo: CouncilIo = {
	home: () => homedir(),
	isDirectory: (path) => {
		try {
			return statSync(path).isDirectory();
		} catch {
			return false;
		}
	},
	kind: (path) => {
		try {
			const stat = lstatSync(path);
			if (stat.isSymbolicLink()) return "link";
			return stat.isDirectory() ? "directory" : "file";
		} catch {
			return "missing";
		}
	},
	read: (path) => {
		try {
			return readFileSync(path);
		} catch {
			return undefined;
		}
	},
	mkdir: (path) => void mkdirSync(path, { recursive: true }),
	write: (path, data) => writeFileSync(path, data),
};
