import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

import type { GitHubApp, GitHubAppDelivery, GitHubAppInstallation } from "@theholocron/github-client";
import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import type { PluginLoader } from "../../plugin/index.js";
import { appRows } from "./app-rows.js";
import { runDoctorGitHubApp } from "./doctor-github-app.js";
import type { GitHubAppApi, RunDoctorGitHubAppInput } from "./doctor-github-app.type.js";
import { parseManifest } from "./parse-manifest.js";
import { permissionGaps } from "./permission-gaps.js";
import { appSettingsUrl, installationSettingsUrl } from "./settings-urls.js";

// Put together from parts so the source holds no PEM block for a secret scanner to take for a real key.
const KEY = ["-----BEGIN", "RSA PRIVATE KEY-----\nSECRETKEYBODY\n-----END", "RSA PRIVATE KEY-----\n"].join(" ");
const MANIFEST = JSON.stringify({
	default_permissions: { checks: "write", metadata: "read" },
	default_events: ["push", "pull_request_review"],
});
const INSTANCES = [{ name: "Sentinel", manifest: "m.json", environment: "Sentinel" }];

const app = (over: Partial<GitHubApp> = {}): GitHubApp => ({
	slug: "sentinel",
	name: "Sentinel",
	owner: { login: "theholocron", type: "Organization" },
	permissions: { checks: "write", metadata: "read" },
	events: ["push", "pull_request_review"],
	...over,
});
const installation = (over: Partial<GitHubAppInstallation> = {}): GitHubAppInstallation => ({
	id: 7,
	account: { login: "theholocron", type: "Organization" },
	permissions: { checks: "write", metadata: "read" },
	events: ["push", "pull_request_review"],
	suspended: false,
	...over,
});

interface Fakes {
	vault?: unknown;
	live?: GitHubApp;
	installations?: GitHubAppInstallation[];
	getApp?: GitHubAppApi["getApp"];
	/** The delivery log: deliveries, or an error to throw. Left out, the log is empty. `false` is a reader with no log. */
	deliveries?: GitHubAppDelivery[] | Error | false;
	manifest?: string | Error;
	instances?: unknown;
}

async function run(fakes: Fakes = {}, extra: Partial<RunDoctorGitHubAppInput> = {}) {
	const lines: string[] = [];
	const vault =
		"vault" in fakes
			? fakes.vault
			: {
					providerName: "1password",
					readEnvironment: async () => ({ GITHUB_APP_ID: "42", GITHUB_APP_PRIVATE_KEY: KEY }),
				};
	const loader = {
		load: async () => undefined,
		loadFailures: () => [],
		loadedKeys: () => ["vault"],
		has: (key: string) => key === "vault" && vault !== undefined,
		get: () => vault,
	} as unknown as PluginLoader;
	const report = await runDoctorGitHubApp({
		loaded: {
			resolved: resolveConfig({
				name: "demo",
				org: "acme",
				providers: {},
				githubApps: "instances" in fakes ? fakes.instances : INSTANCES,
			} as never),
			filepath: "/tmp/x",
		},
		context: { repoRoot: "/tmp/test" },
		loader,
		readManifest: () => {
			if (fakes.manifest instanceof Error) throw fakes.manifest;
			return fakes.manifest ?? MANIFEST;
		},
		api: {
			getApp: fakes.getApp ?? (async () => fakes.live ?? app()),
			listAppInstallations: async () => fakes.installations ?? [installation()],
			...(fakes.deliveries === false
				? {}
				: {
						listAppDeliveries: async () => {
							if (fakes.deliveries instanceof Error) throw fakes.deliveries;
							return fakes.deliveries || [];
						},
					}),
		},
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
		...extra,
	});
	return { report, text: lines.join("\n") };
}

const attempt = (id: number, guid: string, at: string, statusCode: number): GitHubAppDelivery => ({
	id,
	guid,
	deliveredAt: at,
	redelivery: false,
	statusCode,
	status: statusCode === 200 ? "OK" : statusCode === 0 ? "" : `Invalid HTTP Response: ${statusCode}`,
	event: "check_run",
	action: "completed",
	installationId: 7,
});

describe("status row", () => {
	const manifest = { events: [], permissions: {} };
	const rowOf = (installations: GitHubAppInstallation[]) =>
		appRows("Sentinel - dev", manifest, app(), installations).find((r) => r.id === "Sentinel - dev:status")!;

	it("says which installations are active and which are suspended, and never fails", () => {
		const row = rowOf([
			installation({ id: 1, suspended: true }),
			installation({ id: 2, account: null, suspended: true }),
			installation({ id: 3 }),
		]);
		expect(row.status).toBe("ok");
		expect(row.title).toBe("Sentinel - dev: status");
		expect(row.detail).toBe("3 installation(s): 1 active, 2 suspended (theholocron, installation 2)");
	});

	it("says all active, all suspended, or that there are none", () => {
		expect(rowOf([installation()]).detail).toBe("1 installation(s) active");
		expect(rowOf([installation({ suspended: true })]).detail).toBe("1 installation(s) suspended");
		expect(rowOf([]).detail).toBe("no installations");
	});
});

describe("runDoctorGitHubApp: the deliveries row", () => {
	const deliveriesRow = (report: { rows: { id: string; status: string; detail: string; problems: string[] }[] }) =>
		report.rows.find((r) => r.id === "Sentinel:deliveries")!;

	it("passes when no delivery of the last day failed, or the failures were delivered again successfully", async () => {
		expect(deliveriesRow((await run()).report)).toMatchObject({
			status: "ok",
			detail: "no failed webhook deliveries in the last day",
		});
		const healed = await run({
			deliveries: [
				attempt(1, "a", "2026-11-22T10:00:00Z", 500),
				{ ...attempt(2, "a", "2026-11-22T10:05:00Z", 200), redelivery: true },
			],
		});
		expect(deliveriesRow(healed.report).status).toBe("ok");
	});

	it("asks for the last day only", async () => {
		const asked: unknown[] = [];
		await run(
			{ deliveries: [] },
			{
				now: () => Date.parse("2026-11-22T12:00:00Z"),
				api: {
					getApp: async () => app(),
					listAppInstallations: async () => [installation()],
					listAppDeliveries: async (_creds, opts) => {
						asked.push(opts);
						return [];
					},
				},
			}
		);
		expect(asked).toEqual([{ since: "2026-11-21T12:00:00.000Z" }]);
	});

	it("fails naming the failures and the command that repairs them", async () => {
		const { report } = await run({
			deliveries: [
				attempt(1, "a", "2026-11-22T10:00:00Z", 500),
				attempt(2, "b", "2026-11-22T10:01:00Z", 0),
				{ ...attempt(3, "c", "2026-11-22T10:02:00Z", 200) },
			],
		});
		const row = deliveriesRow(report);
		expect(report.status).toBe("fail");
		expect(row.status).toBe("fail");
		expect(row.detail).toBe(
			"2 failed webhook deliveries in the last day; repair with `holocron redeliver webhooks --app Sentinel`"
		);
		expect(row.problems).toEqual([
			"check_run.completed, Invalid HTTP Response: 500, 2026-11-22T10:00:00Z",
			"check_run.completed, status 0, 2026-11-22T10:01:00Z",
		]);
	});

	it("says `delivery` for one, names an event with no action by its event alone, and counts what it does not name", async () => {
		const one = await run({
			deliveries: [{ ...attempt(1, "a", "2026-11-22T10:00:00Z", 500), action: null, event: "push" }],
		});
		expect(deliveriesRow(one.report).detail).toContain("1 failed webhook delivery in the last day");
		expect(deliveriesRow(one.report).problems).toEqual(["push, Invalid HTTP Response: 500, 2026-11-22T10:00:00Z"]);
		const many = await run({
			deliveries: Array.from({ length: 12 }, (_, i) =>
				attempt(i + 1, `g${i}`, `2026-11-22T10:${String(i).padStart(2, "0")}:00Z`, 500)
			),
		});
		const row = deliveriesRow(many.report);
		expect(row.problems).toHaveLength(11);
		expect(row.problems.at(-1)).toBe("and 2 more");
	});

	it("is a skip with the reason, never a failure, when the log cannot be read, and keeps the key out of it", async () => {
		const { report, text } = await run({ deliveries: new Error(`403 ${KEY}`) });
		expect(deliveriesRow(report).status).toBe("skip");
		expect(deliveriesRow(report).detail).toContain("cannot read the delivery log: 403");
		expect(report.status).toBe("ok");
		expect(`${text}${JSON.stringify(report.rows)}`).not.toContain("SECRETKEYBODY");
	});

	it("is a skip when the reader has no delivery log at all", async () => {
		const { report } = await run({ deliveries: false });
		expect(deliveriesRow(report)).toMatchObject({ status: "skip", detail: "the delivery log is not read here" });
	});
});

describe("runDoctorGitHubApp defaults", () => {
	const loaded = (githubApps: unknown) => ({
		resolved: resolveConfig({ name: "demo", org: "acme", providers: {}, githubApps } as never),
		filepath: "/tmp/x",
	});

	it("prints to the console, logs to the command's logger and builds its own loader when none are given", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		const report = await runDoctorGitHubApp({ loaded: loaded(undefined), context: { repoRoot: "/tmp/test" } });
		const printed = log.mock.calls.map((c) => stripVTControlCharacters(String(c[0]))).join("\n");
		log.mockRestore();

		expect(report.status).toBe("skip");
		expect(printed).toContain("githubApps");
	});

	it("names the App by its slug alone when GitHub does not say who owns it", async () => {
		const { report } = await run({ live: app({ owner: undefined }) });
		const reachable = report.rows.find((r) => r.id.endsWith("reachable"));

		expect(reachable?.status).toBe("ok");
		expect(reachable?.detail).toMatch(/^sentinel, settings: /);
	});

	it("reads the live App through the GitHub client when no reads are given, and keeps the key out of the row", async () => {
		const { report, text } = await run({}, { api: undefined });
		const reachable = report.rows.find((r) => r.id.endsWith("reachable"));

		expect(report.status).toBe("fail");
		expect(reachable?.detail).toContain("cannot call GitHub as the App");
		expect(`${text}${JSON.stringify(report.rows)}`).not.toContain("SECRETKEYBODY");
	});
});

describe("runDoctorGitHubApp", () => {
	it("passes when the App matches its manifest, and names extras as info", async () => {
		const { report, text } = await run({
			installations: [
				installation({
					events: ["push", "pull_request_review", "star"],
					permissions: { checks: "admin", metadata: "read", issues: "read" },
				}),
			],
			live: app({
				events: ["push", "pull_request_review", "star"],
				permissions: { checks: "admin", metadata: "read", issues: "read" },
			}),
		});
		expect(report.status).toBe("ok");
		expect(report.summary).toEqual({ ok: 6, fail: 0, skip: 1 });
		expect(report.rows.find((r) => r.id === "Sentinel:status")?.detail).toBe("1 installation(s) active");
		expect(text).toContain("info: 1 extra event(s) not in the manifest (star)");
		expect(text).toContain("info: 1 extra permission(s) not in the manifest (issues)");
		expect(text).not.toContain("SECRETKEYBODY");
	});

	it("fails on a missing event and ends with the org settings page", async () => {
		const { report } = await run({ live: app({ events: ["push"] }) });
		expect(report.status).toBe("fail");
		const events = report.rows.find((r) => r.id === "Sentinel:events")!;
		expect(events.problems).toEqual([
			"missing event pull_request_review",
			'fix: https://github.com/organizations/theholocron/settings/apps/sentinel/permissions (events are on the same page, under "Subscribe to events")',
		]);
	});

	it("fails on a missing permission and on a lower access level, with the user-owned page", async () => {
		const { report } = await run({
			live: app({ owner: { login: "me", type: "User" }, permissions: { checks: "read" } }),
		});
		const permissions = report.rows.find((r) => r.id === "Sentinel:permissions")!;
		expect(permissions.status).toBe("fail");
		expect(permissions.problems).toEqual([
			"permission checks is read, wants write",
			"missing permission metadata (read)",
			expect.stringContaining("https://github.com/settings/apps/sentinel/permissions"),
		]);
	});

	it("fails an installation that has not accepted the App's update, with its page", async () => {
		const { report } = await run({
			installations: [
				installation({ permissions: { checks: "read", metadata: "read" } }),
				installation({ id: 8, account: { login: "me", type: "User" }, events: ["push"] }),
				installation({ id: 9, account: null, permissions: {} }),
			],
		});
		const row = report.rows.find((r) => r.id === "Sentinel:installations")!;
		expect(row.status).toBe("fail");
		expect(row.problems).toEqual([
			"theholocron has not accepted the current App: permission checks is read, wants write",
			"fix: theholocron accepts the update at https://github.com/organizations/theholocron/settings/installations/7",
			"me has not accepted the current App: missing event pull_request_review",
			"fix: me accepts the update at https://github.com/settings/installations/8",
			expect.stringContaining("installation 9 has not accepted"),
			"fix: installation 9 accepts the update at https://github.com/settings/installations/9",
		]);
	});

	it("skips an instance whose credentials cannot be read, without failing the run", async () => {
		const { report } = await run({
			vault: {
				providerName: "1password",
				readEnvironment: async () => {
					throw new Error("op: not signed in");
				},
			},
		});
		expect(report.status).toBe("skip");
		expect(report.reason).toBe('cannot read the "Sentinel" environment: op: not signed in');
	});

	it("skips when the environment lacks the id or key", async () => {
		const { report } = await run({
			vault: { providerName: "1password", readEnvironment: async () => ({ GITHUB_APP_ID: "42" }) },
		});
		expect(report.reason).toBe(
			'"Sentinel" does not hold SENTINEL_GITHUB_APP_PRIVATE_KEY (or GITHUB_APP_PRIVATE_KEY)'
		);
		const neither = await run({ vault: { providerName: "1password", readEnvironment: async () => ({}) } });
		expect(neither.report.reason).toBe(
			'"Sentinel" does not hold SENTINEL_GITHUB_APP_ID (or GITHUB_APP_ID) or SENTINEL_GITHUB_APP_PRIVATE_KEY (or GITHUB_APP_PRIVATE_KEY)'
		);
	});

	it("reports whether SENTINEL_ALLOWED_OWNERS is set, as a skip when it is not and never a failure", async () => {
		const unset = await run();
		const row = unset.report.rows.find((r) => r.id === "Sentinel:allowed-owners");
		expect(row?.status).toBe("skip");
		expect(row?.detail).toContain("set it before the App is made public");
		expect(unset.report.status).toBe("ok");
		const set = await run({
			vault: {
				providerName: "1password",
				readEnvironment: async () => ({
					GITHUB_APP_ID: "42",
					GITHUB_APP_PRIVATE_KEY: KEY,
					SENTINEL_ALLOWED_OWNERS: " theholocron, rando-id ,",
				}),
			},
		});
		const named = set.report.rows.find((r) => r.id === "Sentinel:allowed-owners");
		expect(named).toMatchObject({ status: "ok", detail: "serves only theholocron, rando-id" });
	});

	it("reads the SENTINEL_ names first and the bare ones as the fallback", async () => {
		const seen: { appId: string; privateKey: string }[] = [];
		const getApp: GitHubAppApi["getApp"] = async (creds) => {
			seen.push(creds);
			return app();
		};
		await run({
			getApp,
			vault: {
				providerName: "1password",
				readEnvironment: async () => ({
					SENTINEL_GITHUB_APP_ID: "7",
					SENTINEL_GITHUB_APP_PRIVATE_KEY: "new\nkey",
					GITHUB_APP_ID: "42",
					GITHUB_APP_PRIVATE_KEY: "old\nkey",
				}),
			},
		});
		await run({ getApp });
		expect(seen).toEqual([
			{ appId: "7", privateKey: "new\nkey" },
			{ appId: "42", privateKey: KEY },
		]);
	});

	it("skips when there is no vault, or one that cannot read an environment", async () => {
		expect((await run({ vault: undefined })).report.reason).toContain("needs a `vault` provider");
		const { report } = await run({ vault: { providerName: "doppler" } });
		expect(report.reason).toBe("doppler cannot read an environment's variables");
	});

	it("turns a key kept on one line back into lines before signing, and leaves a multi-line one as is", async () => {
		const seen: string[] = [];
		const getApp: GitHubAppApi["getApp"] = async (creds) => {
			seen.push(creds.privateKey);
			return app();
		};
		await run(
			{
				getApp,
				vault: {
					providerName: "1password",
					readEnvironment: async () => ({ GITHUB_APP_ID: " 42 ", GITHUB_APP_PRIVATE_KEY: "a\\nb" }),
				},
			},
			{}
		);
		await run({ getApp });
		expect(seen).toEqual(["a\nb", KEY]);
	});

	it("fails when GitHub rejects the JWT, without printing the key", async () => {
		const { report, text } = await run({
			getApp: async () => {
				throw new Error(`GitHub GET /app → 401 (${KEY})`);
			},
		});
		expect(report.status).toBe("fail");
		expect(report.rows[0]!.detail).toBe("cannot call GitHub as the App: GitHub GET /app → 401 ([redacted])");
		expect(text).not.toContain("SECRETKEYBODY");
	});

	it("fails on a manifest that cannot be read or is not valid", async () => {
		const missing = await run({ manifest: new Error("ENOENT: no such file") });
		expect(missing.report.rows[0]).toMatchObject({
			id: "Sentinel:manifest",
			status: "fail",
			detail: "cannot read m.json: ENOENT: no such file",
		});
		const invalid = await run({ manifest: "{ not json" });
		expect(invalid.report.status).toBe("fail");
	});

	it("skips with its reason when nothing is declared", async () => {
		const { report } = await run({ instances: undefined });
		expect(report.status).toBe("skip");
		expect(report.reason).toBe("no `githubApps` are declared in holocron.config.ts");
	});

	it("prints instances under their app heading and label, and the rest flat", async () => {
		const { text } = await run({
			instances: [
				{
					name: "Sentinel - dev",
					app: "Sentinel",
					label: "Dev",
					manifest: "m.json",
					environment: "acme/app - dev",
				},
				{
					name: "Sentinel",
					app: "Sentinel",
					label: "Prod",
					manifest: "m.json",
					environment: "acme/app - prod",
				},
			],
		});
		const lines = text.split("\n");
		expect(lines.filter((l) => l === "Sentinel")).toHaveLength(1);
		expect(lines.indexOf("  Dev")).toBeGreaterThan(lines.indexOf("Sentinel"));
		expect(lines.indexOf("  Prod")).toBeGreaterThan(lines.indexOf("  Dev"));
		expect(text).not.toContain("Sentinel - dev: status");
		expect(text).toMatch(/status\s+1 installation/);
	});

	it("prints an app with no label under its heading without a subheading, beside a flat instance", async () => {
		const { text } = await run({
			instances: [
				{ name: "Plain", manifest: "m.json", environment: "acme/app - ci" },
				{ name: "Sentinel", app: "Sentinel", manifest: "m.json", environment: "acme/app - prod" },
			],
		});
		const lines = text.split("\n");
		expect(text).toContain("Plain: status");
		expect(lines.some((l) => /^ {2}\S.*status/.test(l))).toBe(true);
		expect(lines).toContain("Sentinel");
	});

	it("prints an instance with no app heading flat, with its full row titles", async () => {
		const { text } = await run();
		expect(text).toContain("Sentinel: status");
	});

	it("checks every instance and fails the run when one fails", async () => {
		const { report } = await run({
			instances: [...INSTANCES, { name: "Sentinel - dev", manifest: "m.json", environment: "acme/app - dev" }],
			live: app({ events: [] }),
		});
		expect(report.rows.filter((r) => r.id.endsWith(":reachable")).map((r) => r.title)).toEqual([
			"Sentinel: reachable",
			"Sentinel - dev: reachable",
		]);
		expect(report.status).toBe("fail");
	});

	it("reads the manifest from the directory and prints to the console by default", async () => {
		const root = mkdtempSync(join(tmpdir(), "doctor-app-"));
		writeFileSync(join(root, "m.json"), MANIFEST);
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			const { report } = await run(
				{},
				{ readManifest: undefined, context: { repoRoot: root }, print: undefined }
			);
			expect(report.status).toBe("ok");
			expect(log).toHaveBeenCalled();
		} finally {
			log.mockRestore();
		}
	});
});

describe("parseManifest", () => {
	it("reads permissions and events", () => {
		expect(parseManifest(MANIFEST)).toEqual({
			permissions: { checks: "write", metadata: "read" },
			events: ["push", "pull_request_review"],
		});
	});

	it("treats a missing event list as empty", () => {
		expect(parseManifest('{"default_permissions":{}}').events).toEqual([]);
	});

	it.each([
		['{"default_permissions":[]}', /default_permissions. must be an object/],
		["{}", /default_permissions. must be an object/],
		['{"default_permissions":{"checks":"owner"}}', /checks. must be read, write or admin, got "owner"/],
		['{"default_permissions":{},"default_events":"push"}', /default_events. must be a list/],
		['{"default_permissions":{},"default_events":[1]}', /default_events. must be a list/],
	])("rejects %s", (text, message) => {
		expect(() => parseManifest(text)).toThrow(message);
	});
});

describe("permissionGaps", () => {
	it("orders read < write < admin and reports what is missing", () => {
		expect(permissionGaps({ a: "write", b: "read", c: "read" }, { a: "admin", b: "read" })).toEqual([
			"missing permission c (read)",
		]);
		expect(permissionGaps({ a: "admin" }, { a: "write" })).toEqual(["permission a is write, wants admin"]);
		expect(permissionGaps({ a: "read" }, { a: "bogus" })).toEqual(["permission a is bogus, wants read"]);
	});
});

describe("settings urls", () => {
	it("picks the organization or the user page, and falls back to the user page without an owner", () => {
		expect(appSettingsUrl(app())).toBe(
			"https://github.com/organizations/theholocron/settings/apps/sentinel/permissions"
		);
		expect(appSettingsUrl(app({ owner: null }))).toBe("https://github.com/settings/apps/sentinel/permissions");
		expect(installationSettingsUrl({ login: "o", type: "Organization" }, 3)).toBe(
			"https://github.com/organizations/o/settings/installations/3"
		);
		expect(installationSettingsUrl(null, 3)).toBe("https://github.com/settings/installations/3");
	});
});
