import { describe, expect, it } from "vitest";

import type { PluginToken } from "../../../auth/index.js";
import type { PermissionTable } from "../permission-tables/index.js";
import { comparePermissions } from "./compare-permissions.js";

const token: PluginToken = {
	envName: "HOLOCRON_ACME_TOKEN",
	keyringKey: "acme",
	expect: { permissions: { dev: { Read: "required" } } },
};

describe("comparePermissions", () => {
	it("matches ids without regard to case", () => {
		const tables = [{ heading: "Acme", rows: { read: { dev: "required" as const } }, access: {} }];
		expect(comparePermissions([token], tables, "acme")).toEqual([]);
	});

	it("prefers the table whose heading names the env var", () => {
		const tables: PermissionTable[] = [
			{ heading: "Acme", rows: {}, access: {} },
			{ heading: "HOLOCRON_ACME_TOKEN", rows: { read: { dev: "required" as const } }, access: {} },
		];
		expect(comparePermissions([token], tables, "acme")).toEqual([]);
	});

	it("says what a layer's blank cell is against a declared rule", () => {
		const tables: PermissionTable[] = [{ heading: "Acme", rows: { read: {} }, access: {} }];
		expect(comparePermissions([token], tables, "acme")).toEqual([
			{
				envName: "HOLOCRON_ACME_TOKEN",
				layer: "dev",
				permission: "Read",
				detail: "declared required, tokens.mdx says nothing",
			},
		]);
	});

	describe("access", () => {
		const writer: PluginToken = {
			...token,
			expect: { permissions: { dev: { Read: "required", Other: "required" } }, writes: ["Read"] },
		};
		const rows = { read: { dev: "required" as const }, other: { dev: "required" as const } };

		it("agrees when a write is marked write and the rest say read or nothing", () => {
			const both: PermissionTable[] = [{ heading: "Acme", rows, access: { read: "write", other: "read" } }];
			expect(comparePermissions([writer], both, "acme")).toEqual([]);
			const blank: PermissionTable[] = [{ heading: "Acme", rows, access: { read: "write" } }];
			expect(comparePermissions([writer], blank, "acme")).toEqual([]);
		});

		it("fails a write the table calls read, and a read the table calls write", () => {
			const tables: PermissionTable[] = [{ heading: "Acme", rows, access: { other: "write" } }];
			expect(comparePermissions([writer], tables, "acme")).toEqual([
				{
					envName: "HOLOCRON_ACME_TOKEN",
					layer: "dev",
					permission: "Read",
					detail: "declared write, tokens.mdx says read access",
				},
				{
					envName: "HOLOCRON_ACME_TOKEN",
					layer: "dev",
					permission: "Other",
					detail: "declared read, tokens.mdx says write access",
				},
			]);
		});

		it("does not compare the access of an absent permission", () => {
			const absent: PluginToken = { ...token, expect: { permissions: { dev: { Read: "absent" } } } };
			const tables: PermissionTable[] = [
				{ heading: "Acme", rows: { read: { dev: "absent" } }, access: { read: "write" } },
			];
			expect(comparePermissions([absent], tables, "acme")).toEqual([]);
		});
	});
});
