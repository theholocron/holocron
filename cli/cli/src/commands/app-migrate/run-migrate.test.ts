import { describe, expect, it, vi } from "vitest";

import type { RunMigrateInput } from "./app-migrate.type.js";
import { runMigrate } from "./run-migrate.js";

const SECRET = "postgres://user:s3cret@host/db";

function setup(over: Partial<RunMigrateInput> = {}, status: number | null = 0, error?: Error) {
	const spawn = vi.fn((_command: string, _options: object) => ({ status, ...(error ? { error } : {}) }));
	const print = vi.fn();
	const logger = { info: vi.fn() };
	const input = {
		appName: "api",
		migrate: { run: "pnpm db:migrate", env: "DATABASE_URL" },
		repoRoot: "/r",
		value: SECRET,
		print,
		logger,
		spawn,
		inherit: { PATH: "/bin", HOLOCRON_MIGRATE_VALUE: SECRET, DATABASE_URL: "old" },
		...over,
	} as unknown as RunMigrateInput;
	return { spawn, print, logger, report: runMigrate(input) };
}

describe("runMigrate", () => {
	it("runs the command in the repository root with the named variable set to the value", () => {
		const s = setup();
		expect(s.report).toEqual({ status: "ok", message: "api: migrated" });
		expect(s.spawn).toHaveBeenCalledWith("pnpm db:migrate", {
			cwd: "/r",
			env: { PATH: "/bin", DATABASE_URL: SECRET },
		});
	});

	it("does not pass the carrier variable on to the command", () => {
		const s = setup();
		const env = (s.spawn.mock.calls[0]![1] as { env: Record<string, string> }).env;
		expect(env).not.toHaveProperty("HOLOCRON_MIGRATE_VALUE");
	});

	it("never prints or logs the value", () => {
		const s = setup();
		const shown = JSON.stringify([s.print.mock.calls, s.logger.info.mock.calls]);
		expect(shown).not.toContain("s3cret");
		expect(shown).toContain("DATABASE_URL");
	});

	it("runs nothing with --no-migrate", () => {
		const s = setup({ skip: true });
		expect(s.report.status).toBe("skipped");
		expect(s.spawn).not.toHaveBeenCalled();
	});

	it("only says what it would run on a dry run, even with no value", () => {
		const s = setup({ dryRun: true, value: undefined });
		expect(s.report).toMatchObject({
			status: "dry-run",
			message: expect.stringContaining("would: run `pnpm db:migrate`"),
		});
		expect(s.spawn).not.toHaveBeenCalled();
	});

	it("fails with no value, naming both variables, and runs nothing", () => {
		const s = setup({ value: undefined });
		expect(s.report.status).toBe("fail");
		expect(s.report.message).toContain("DATABASE_URL (or HOLOCRON_MIGRATE_VALUE)");
		expect(s.spawn).not.toHaveBeenCalled();
	});

	it("treats an empty value as none", () => {
		expect(setup({ value: "" }).report.status).toBe("fail");
	});

	it("fails with the exit code when the command fails, and says nothing was deployed", () => {
		const s = setup({}, 3);
		expect(s.report.status).toBe("fail");
		expect(s.report.message).toContain("(exit 3)");
		expect(s.report.message).toContain("nothing was deployed");
		expect(s.print).toHaveBeenCalledWith(expect.stringContaining("exit 3"));
	});

	it("fails with the spawn error when the command cannot start", () => {
		const s = setup({}, null, new Error("spawn sh ENOENT"));
		expect(s.report.message).toContain("failed: spawn sh ENOENT");
	});

	it("fails when the command is stopped by a signal", () => {
		expect(setup({}, null).report.message).toContain("(exit signal)");
	});

	it("works with no logger", () => {
		expect(setup({ logger: undefined }).report.status).toBe("ok");
	});
});
