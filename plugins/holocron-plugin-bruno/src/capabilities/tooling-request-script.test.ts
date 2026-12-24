import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BrunoTooling, type BrunoToolingOptions } from "./tooling.js";

const SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";
const COLLECTION = "apps/a/requests/collection.json";
const OPENCOLLECTION = ".bruno/collections/app-a/opencollection.yml";
const PING = ".bruno/collections/app-a/ping.yml";

const collection = {
	info: { name: "App A", schema: SCHEMA },
	item: [{ name: "ping", request: { method: "GET", header: [], url: "{{baseUrl}}/ping" } }],
};

let root: string;
const put = (path: string, value: unknown) => {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), JSON.stringify(value));
};
const read = (path: string) => readFileSync(join(root, path), "utf8");
const tool = (options: BrunoToolingOptions = {}) =>
	new BrunoTooling({ repoRoot: root, workspaceName: "W", ...options });
const sync = (options: BrunoToolingOptions = {}) =>
	tool(options).workspace({ collectionFiles: [COLLECTION], envFiles: [], repoRoot: root });

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "bruno-script-"));
	put(COLLECTION, collection);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the collection's pre-request script in the workspace", () => {
	it("is not written for a repo that does not use the base URL override", async () => {
		await sync();
		expect(read(OPENCOLLECTION)).not.toContain("HOLOCRON_BASE_URL");
	});

	it("is written when baseUrlDomains is set, with the secrets the config wires", async () => {
		await sync({
			baseUrlDomains: ["example.dev"],
			secretRefs: { authToken: "TOKEN" },
			secretCommands: { sessionKey: ["make-key"] },
		});
		const text = read(OPENCOLLECTION);
		expect(text).toContain("HOLOCRON_BASE_URL");
		expect(text).toContain("authToken");
		expect(text).toContain("sessionKey");
	});

	it("is written without baseUrlDomains when requestScript is true, and left out when it is false", async () => {
		await sync({ requestScript: true });
		expect(read(OPENCOLLECTION)).toContain("HOLOCRON_BASE_URL");
		await sync({ baseUrlDomains: ["example.dev"], requestScript: false });
		expect(read(OPENCOLLECTION)).not.toContain("HOLOCRON_BASE_URL");
	});

	it("regenerates the workspace when a repo adopts it and is then in sync", async () => {
		await sync();
		const adopted = await sync({ requestScript: true });
		expect(adopted.files.find((f) => f.path === OPENCOLLECTION)?.state).toBe("changed");
		const again = await sync({ requestScript: true });
		expect(new Set(again.files.map((f) => f.state))).toEqual(new Set(["unchanged"]));
	});

	it("is never written back to the request file when the workspace is edited", async () => {
		await sync({ requestScript: true });
		writeFileSync(join(root, PING), read(PING).replace("/ping", "/ping-two"));
		await sync({ requestScript: true });
		const source = readFileSync(join(root, COLLECTION), "utf8");
		expect(source).toContain("/ping-two");
		expect(source).not.toContain("HOLOCRON_BASE_URL");
		expect(JSON.parse(source)).not.toHaveProperty("event");
	});
});

describe("the collection's pre-request script in an export", () => {
	it("is in the Bruno JSON file when it is on", async () => {
		const outDir = join(root, "out");
		const input = { collectionFiles: [COLLECTION], envFiles: [], outDir, repoRoot: root };
		const { files } = await tool({ requestScript: true }).export(input);
		expect(readFileSync(join(outDir, files[0] as string), "utf8")).toContain("HOLOCRON_BASE_URL");
		const off = await tool().export(input);
		expect(readFileSync(join(outDir, off.files[0] as string), "utf8")).not.toContain("HOLOCRON_BASE_URL");
	});
});
