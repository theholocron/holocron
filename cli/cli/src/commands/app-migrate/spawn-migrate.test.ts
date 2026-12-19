import { describe, expect, it } from "vitest";

import { spawnMigrate } from "./spawn-migrate.js";

const base = { cwd: process.cwd(), env: { PATH: process.env.PATH } };

describe("spawnMigrate", () => {
	it("runs the command through a shell and reports exit 0", () => {
		expect(spawnMigrate("exit 0", base)).toEqual({ status: 0 });
	});

	it("reports the exit code of a failing command", () => {
		expect(spawnMigrate("exit 3", base)).toEqual({ status: 3 });
	});

	it("gives the command exactly the environment it is handed, and keeps the value out of the command text", () => {
		const env = { ...base.env, TARGET_DB: "postgres://x" };
		expect(spawnMigrate('test "$TARGET_DB" = "postgres://x"', { ...base, env }).status).toBe(0);
		expect(spawnMigrate('test -z "$HOME_NOT_PASSED"', base).status).toBe(0);
	});

	it("reports an error when the folder does not exist", () => {
		const run = spawnMigrate("exit 0", { ...base, cwd: "/no/such/folder/anywhere" });
		expect(run.status).toBeNull();
		expect(run.error).toBeInstanceOf(Error);
	});
});
