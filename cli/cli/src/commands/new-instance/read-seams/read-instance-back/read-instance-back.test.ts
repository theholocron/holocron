import { describe, expect, it, vi } from "vitest";

import type { InstanceSetup } from "../../run-new-instance/run-new-instance.type.js";
import { fakePorts, fakeSession, OK_ROW } from "../instance-fixtures/instance.fixtures.js";
import { readInstanceBack } from "./read-instance-back.js";

const setup: InstanceSetup = {
	app: "sentinel",
	target: "preview",
	layer: "preview",
	project: "sentinel-preview",
	domain: "sentinel-preview.example.dev",
	environment: "theholocron/holocron - preview",
	copyEnvironment: "theholocron/holocron - prod",
	declaration: { generate: [], values: {}, copy: [] },
	filter: { keys: [], prefixes: [] },
	appNames: [],
	appInstance: "Sentinel - preview",
	tokens: [],
};

describe("readInstanceBack", () => {
	it("runs the three read-backs and returns their rows in order, each over the config it needs", async () => {
		const session = fakeSession();
		const ports = fakePorts();
		const rows = await readInstanceBack({ setup, session, ports });
		expect(rows.map((row) => row.id)).toEqual(["instance:webhook", "instance:github-app", "instance:secrets"]);
		expect(ports.webhookRow).toHaveBeenCalledWith({ domain: "sentinel-preview.example.dev" });
		// The App is judged over the repository root's config, which declares `githubApps`...
		expect(ports.instanceAppRows).toHaveBeenCalledWith({
			loaded: session.rootLoaded,
			context: session.rootContext,
			loader: session.rootLoader,
			instanceName: "Sentinel - preview",
		});
		// ...and the secrets over the app's, which declares `repo.secrets.deploy`.
		expect(ports.instanceSecretsRow).toHaveBeenCalledWith({
			loaded: session.appLoaded,
			context: session.appContext,
			loader: session.appLoader,
			environment: "theholocron/holocron - preview",
		});
	});

	it("flattens the several rows `doctor github-app` returns", async () => {
		const ports = fakePorts({
			instanceAppRows: vi.fn(async () => [
				{ ...OK_ROW, id: "a" },
				{ ...OK_ROW, id: "b" },
			]),
		});
		const rows = await readInstanceBack({ setup, session: fakeSession(), ports });
		expect(rows.map((row) => row.id)).toEqual(["instance:webhook", "a", "b", "instance:secrets"]);
	});

	it("skips the webhook, saying why, when the instance has no domain", async () => {
		const { domain: _domain, ...noDomain } = setup;
		const ports = fakePorts();
		const rows = await readInstanceBack({ setup: noDomain, session: fakeSession(), ports });
		expect(rows[0]).toMatchObject({ id: "instance:webhook", status: "skip" });
		expect(rows[0]?.detail).toMatch(/no domain/);
		expect(ports.webhookRow).not.toHaveBeenCalled();
	});

	it("skips the App, saying why, when no App is declared for the Environment", async () => {
		const { appInstance: _app, ...noApp } = setup;
		const ports = fakePorts();
		const rows = await readInstanceBack({ setup: noApp, session: fakeSession(), ports });
		expect(rows[1]).toMatchObject({ id: "instance:github-app", status: "skip" });
		expect(rows[1]?.detail).toMatch(/theholocron\/holocron - preview/);
		expect(ports.instanceAppRows).not.toHaveBeenCalled();
	});

	it("turns a read-back that throws into a failing row and still runs the others", async () => {
		const ports = fakePorts({
			webhookRow: vi.fn(async () => {
				throw new Error("dns");
			}),
			instanceAppRows: vi.fn(async () => {
				throw new Error("jwt");
			}),
			instanceSecretsRow: vi.fn(async () => {
				throw new Error("vault");
			}),
		});
		const rows = await readInstanceBack({ setup, session: fakeSession(), ports });
		expect(rows.map((row) => [row.id, row.status, row.detail])).toEqual([
			["instance:webhook", "fail", "could not run: dns"],
			["instance:github-app", "fail", "could not run: jwt"],
			["instance:secrets", "fail", "could not run: vault"],
		]);
	});
});
