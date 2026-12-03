import { describe, expect, it } from "vitest";

import { COMMAND_MODULES } from "../command-modules/index.js";
import { commandProgressLabel, PROGRESS_EXEMPT } from "./command-progress.js";

describe("commandProgressLabel", () => {
	it("names a command by its words", () => {
		expect(commandProgressLabel(["doctor", "secrets"])).toBe("doctor secrets…");
		expect(commandProgressLabel(["provider"])).toBe("provider…");
	});

	it("uses at most the first three words", () => {
		expect(commandProgressLabel(["a", "b", "c", "d"])).toBe("a b c…");
	});

	it("reads a word that yargs parsed as a number", () => {
		expect(commandProgressLabel(["show", 2])).toBe("show 2…");
	});

	it("gives the menu, with no command words, nothing", () => {
		expect(commandProgressLabel([])).toBeUndefined();
	});

	it("gives a command that hands the terminal to something else nothing, and the commands under it", () => {
		expect(commandProgressLabel(["run"])).toBeUndefined();
		expect(commandProgressLabel(["run", "ci"])).toBeUndefined();
		expect(commandProgressLabel(["deploy", "on-release"])).toBeUndefined();
		expect(commandProgressLabel(["new", "tunnel"])).toBeUndefined();
		expect(commandProgressLabel(["publish", "package"])).toBeUndefined();
	});

	it("exempts only `deploy` itself, not the commands under it that call an API", () => {
		expect(commandProgressLabel(["deploy"])).toBeUndefined();
		expect(commandProgressLabel(["deploy", "cleanup-preview"])).toBe("deploy cleanup-preview…");
	});

	it("does not exempt a sibling that shares a first word", () => {
		expect(commandProgressLabel(["new", "issue"])).toBe("new issue…");
		expect(commandProgressLabel(["install", "other"])).toBe("install other…");
	});
});

describe("PROGRESS_EXEMPT", () => {
	const top = (command: unknown): string => String(Array.isArray(command) ? command[0] : command).split(" ")[0] ?? "";
	const known = new Set(COMMAND_MODULES.map((m) => top(m.command)));

	it("names only commands the CLI has, each with a reason", () => {
		const unknown = PROGRESS_EXEMPT.filter((e) => !known.has(e.command.split(" ")[0]!)).map((e) => e.command);
		const unexplained = PROGRESS_EXEMPT.filter((e) => e.reason.length <= 10).map((e) => e.command);
		expect(unknown).toEqual([]);
		expect(unexplained).toEqual([]);
	});

	it("names each command once", () => {
		const names = PROGRESS_EXEMPT.map((e) => e.command);
		expect(new Set(names).size).toBe(names.length);
	});
});
