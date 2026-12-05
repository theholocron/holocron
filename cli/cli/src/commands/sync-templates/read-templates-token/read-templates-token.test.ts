import { clearCredentials, setCredentials } from "@theholocron/kyber/secrets";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PluginLoader } from "../../../plugin/index.js";
import { readTemplatesToken } from "./read-templates-token.js";
import type { ReadTemplatesTokenInput } from "./read-templates-token.type.js";

const loader = (load = vi.fn(async () => {}), failures: unknown[] = []) =>
	({ load, loadFailures: () => failures }) as unknown as PluginLoader;
const input = (extra: Partial<ReadTemplatesTokenInput> = {}): ReadTemplatesTokenInput => ({
	tokens: {},
	env: {},
	ci: false,
	makeLoader: () => loader(),
	...extra,
});

afterEach(() => clearCredentials());

describe("readTemplatesToken", () => {
	it("finds HOLOCRON_TEMPLATES_TOKEN in the process environment", async () => {
		expect(await readTemplatesToken(input({ env: { HOLOCRON_TEMPLATES_TOKEN: "from-env" } }))).toEqual({
			token: "from-env",
		});
	});
	it("finds it in the credentials the loader filled (the local or dev Environment)", async () => {
		const load = vi.fn(async () => setCredentials("test", { HOLOCRON_TEMPLATES_TOKEN: "from-vault" }));
		expect(await readTemplatesToken(input({ makeLoader: () => loader(load) }))).toEqual({ token: "from-vault" });
		expect(load).toHaveBeenCalled();
	});
	it("looks for nothing when a --token was given or in CI", async () => {
		const load = vi.fn(async () => {});
		const make = () => loader(load);
		expect(await readTemplatesToken(input({ tokens: { cliToken: "t" }, makeLoader: make }))).toEqual({});
		expect(await readTemplatesToken(input({ tokens: { cliTokens: { github: "t" } }, makeLoader: make }))).toEqual(
			{}
		);
		expect(await readTemplatesToken(input({ ci: true, makeLoader: make }))).toEqual({});
		expect(load).not.toHaveBeenCalled();
	});
	it("names a failed read of an Environment in the note", async () => {
		const failures = [{ key: "credentials", provider: "1password", error: new Error("not signed in") }];
		const note = await readTemplatesToken(input({ makeLoader: () => loader(undefined, failures) }));
		expect(note.note).toContain("1password: not signed in");
	});

	it("gives a note, never a failure, when none is found or the load throws", async () => {
		expect(await readTemplatesToken(input())).toMatchObject({
			note: expect.stringContaining("no HOLOCRON_TEMPLATES_TOKEN"),
		});
		const bad = vi.fn(async () => {
			throw new Error("not signed in");
		});
		expect(await readTemplatesToken(input({ makeLoader: () => loader(bad) }))).toMatchObject({
			note: expect.stringContaining("not signed in"),
		});
	});
});
