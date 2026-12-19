import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { appMigrate } from "./app-migrate.js";

describe("appMigrate", () => {
	it("is undefined for an app that sets no `migrate`", () => {
		expect(appMigrate("api", {})).toBeUndefined();
	});

	it("reads the command and the variable it takes its target from", () => {
		expect(appMigrate("api", { migrate: { run: "pnpm db:migrate", env: "DATABASE_URL" } })).toEqual({
			run: "pnpm db:migrate",
			env: "DATABASE_URL",
		});
	});

	it.each([
		["a string", "pnpm db:migrate"],
		["null", null],
		["an array", ["pnpm db:migrate"]],
	])("refuses `migrate` as %s", (_name, migrate) => {
		expect(() => appMigrate("api", { migrate })).toThrow(ConfigError);
		expect(() => appMigrate("api", { migrate })).toThrow(/migrate` is \{ run, env \}/);
	});

	it.each([
		["missing", {}],
		["empty", { run: "  " }],
		["not a string", { run: 7 }],
	])("refuses a command that is %s", (_name, partial) => {
		expect(() => appMigrate("api", { migrate: { env: "DATABASE_URL", ...partial } })).toThrow(/migrate\.run/);
	});

	it.each([
		["missing", undefined],
		["with a dash", "DATABASE-URL"],
		["starting with a digit", "1URL"],
		["with a space", "DATABASE URL"],
		["not a string", 3],
	])("refuses a variable name that is %s", (_name, env) => {
		expect(() => appMigrate("api", { migrate: { run: "x", env } })).toThrow(/migrate\.env/);
	});
});
