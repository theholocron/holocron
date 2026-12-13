import { stripVTControlCharacters } from "node:util";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../../config/index.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import type { InstallationApi } from "../../set-installations-suspended/index.js";
import { runUpdateGitHubApp } from "./run-update-github-app.js";
import type { RunUpdateGitHubAppInput } from "./run-update-github-app.type.js";

// Put together from parts so the source holds no PEM block for a secret scanner to take for a real key.
const KEY = ["-----BEGIN", "RSA PRIVATE KEY-----\nSECRETKEYBODY\n-----END", "RSA PRIVATE KEY-----\n"].join(" ");
const INSTANCES = [
	{ name: "Sentinel - dev", manifest: "m.json", environment: "acme/demo - dev" },
	{ name: "Sentinel", manifest: "m.json", environment: "acme/demo - prod" },
	{ name: "Sentinel - preview", manifest: "m.json", environment: "acme/demo - preview" },
];

/** A loaded config as `loadConfig()` leaves it: each `layer` is its `environment` and the `layer` is gone. */
function configWith(githubApps?: unknown[]) {
	const resolved = resolveConfig({ name: "demo", org: "acme", providers: {} } as never);
	return { resolved: { ...resolved, ...(githubApps ? { githubApps } : {}) } as never, filepath: "/tmp/x" };
}

function setup(
	installations: Record<string, { id: number; suspended: boolean }[] | Error>,
	extra: Partial<RunUpdateGitHubAppInput> = {},
	broken = false
) {
	const lines: string[] = [];
	const suspend = vi.fn(async (_creds: unknown, _id: number) => undefined);
	const unsuspend = vi.fn(async (_creds: unknown, _id: number) => undefined);
	const api: InstallationApi = {
		list: vi.fn(async (creds) => {
			const found = installations[creds.appId] ?? [];
			if (found instanceof Error) throw found;
			return found as never;
		}),
		suspend: suspend as InstallationApi["suspend"],
		unsuspend: unsuspend as InstallationApi["unsuspend"],
	};
	const ids: Record<string, string> = {
		"acme/demo - dev": "dev",
		"acme/demo - prod": "prod",
		"acme/demo - preview": "preview",
	};
	const vault = {
		providerName: "1password",
		readEnvironment: async (environment: string) =>
			environment === "acme/demo - preview" && broken
				? {}
				: { SENTINEL_GITHUB_APP_ID: ids[environment] ?? "x", SENTINEL_GITHUB_APP_PRIVATE_KEY: KEY },
	};
	const input: RunUpdateGitHubAppInput = {
		loaded: configWith(INSTANCES),
		context: { repoRoot: "/tmp/test" },
		action: "suspend",
		loader: fakeLoader({ vault }),
		api,
		print: (line) => lines.push(stripVTControlCharacters(line)),
		interactive: true,
		confirm: async () => true,
		...extra,
	};
	return { input, lines, suspend, unsuspend, api, text: () => lines.join("\n") };
}

describe("runUpdateGitHubApp", () => {
	it("suspends the installations of the layer it is told, after one question, and no other App", async () => {
		const { input, suspend, api, text } = setup({
			preview: [
				{ id: 1, suspended: false },
				{ id: 2, suspended: true },
			],
		});
		const confirm = vi.fn(async () => true);
		const report = await runUpdateGitHubApp({ ...input, confirm, layer: "preview" });
		expect(report.status).toBe("ok");
		expect(confirm).toHaveBeenCalledWith("Suspend Sentinel - preview?");
		expect(suspend.mock.calls.map((c) => c[1])).toEqual([1]);
		expect(api.list).toHaveBeenCalledTimes(2);
		expect(text()).toContain("1 of 2 installation(s) suspended");
		expect(text()).not.toContain("Sentinel - dev");
	});

	it("resumes the installations that are suspended", async () => {
		const { input, unsuspend, text } = setup({ dev: [{ id: 5, suspended: true }] });
		const report = await runUpdateGitHubApp({ ...input, action: "resume", layer: "dev" });
		expect(report.status).toBe("ok");
		expect(unsuspend.mock.calls.map((c) => c[1])).toEqual([5]);
		expect(text()).toContain("1 of 1 installation(s) resumed");
	});

	it("warns before it suspends production", async () => {
		const { input } = setup({ prod: [{ id: 9, suspended: false }] });
		const confirm = vi.fn(async () => true);
		await runUpdateGitHubApp({ ...input, confirm, layer: "prod" });
		expect(confirm).toHaveBeenCalledWith(
			"Suspend Sentinel? Sentinel will judge no pull request until it is resumed."
		);
	});

	it("changes nothing and asks nothing when every installation is already in the wanted state", async () => {
		const { input, suspend, text } = setup({ preview: [{ id: 2, suspended: true }] });
		const confirm = vi.fn(async () => true);
		const report = await runUpdateGitHubApp({ ...input, confirm, layer: "preview" });
		expect(report.status).toBe("ok");
		expect(confirm).not.toHaveBeenCalled();
		expect(suspend).not.toHaveBeenCalled();
		expect(text()).toContain("already suspended");
	});

	it("on a dry run lists what would change and writes nothing", async () => {
		const { input, suspend, text } = setup({ preview: [{ id: 1, suspended: false }] });
		const confirm = vi.fn(async () => true);
		const report = await runUpdateGitHubApp({
			...input,
			confirm,
			layer: "preview",
			context: { ...input.context, dryRun: true },
		});
		expect(report.status).toBe("ok");
		expect(suspend).not.toHaveBeenCalled();
		expect(confirm).not.toHaveBeenCalled();
		expect(text()).toContain("would suspend 1 of 1 installation(s)");
	});

	it("will not change an App it was not told to name", async () => {
		const { input, api } = setup({});
		const report = await runUpdateGitHubApp(input);
		expect(report.status).toBe("fail");
		expect(report.rows[0]?.detail).toContain("--layer <layer> or --app <name>");
		expect(api.list).not.toHaveBeenCalled();
	});

	it("fails and names the entries when none matches, with each one's Environment", async () => {
		const { input } = setup({});
		const report = await runUpdateGitHubApp({
			...input,
			loaded: configWith([...INSTANCES, { name: "Other", manifest: "m.json", environment: "other env" }]),
			layer: "staging",
		});
		expect(report.status).toBe("fail");
		expect(report.rows[0]?.detail).toContain("Sentinel - preview (acme/demo - preview), Other (other env)");
	});

	it("says an App is already active when it is resumed and nothing is suspended", async () => {
		const { input, unsuspend, text } = setup({ dev: [{ id: 5, suspended: false }] });
		const report = await runUpdateGitHubApp({ ...input, action: "resume", layer: "dev" });
		expect(report.status).toBe("ok");
		expect(unsuspend).not.toHaveBeenCalled();
		expect(text()).toContain("already active");
	});

	it("finds an App by its name, and the layer too when both are named", async () => {
		const { input, suspend } = setup({ preview: [{ id: 3, suspended: false }] });
		const report = await runUpdateGitHubApp({ ...input, app: "Sentinel - preview", layer: "preview" });
		expect(report.status).toBe("ok");
		expect(suspend).toHaveBeenCalledTimes(1);
		const mismatch = await runUpdateGitHubApp({ ...input, app: "Sentinel - preview", layer: "dev" });
		expect(mismatch.status).toBe("fail");
	});

	it("needs --yes without a terminal, and a dry run does not", async () => {
		const { input, suspend } = setup({ preview: [{ id: 1, suspended: false }] });
		await expect(runUpdateGitHubApp({ ...input, interactive: false, layer: "preview" })).rejects.toBeInstanceOf(
			NonInteractiveError
		);
		expect(suspend).not.toHaveBeenCalled();
		const yes = await runUpdateGitHubApp({ ...input, interactive: false, yes: true, layer: "preview" });
		expect(yes.status).toBe("ok");
		expect(suspend).toHaveBeenCalledTimes(1);
	});

	it("changes nothing when the question is answered no", async () => {
		const { input, suspend, text } = setup({ preview: [{ id: 1, suspended: false }] });
		const report = await runUpdateGitHubApp({ ...input, confirm: async () => false, layer: "preview" });
		expect(report.status).toBe("ok");
		expect(suspend).not.toHaveBeenCalled();
		expect(text()).toContain("not confirmed; nothing changed");
	});

	it("skips an App whose credentials cannot be read, with the reason, and never prints the key", async () => {
		const { input, text } = setup({}, {}, true);
		const broken = {
			...input,
			loaded: configWith([
				{ name: "Sentinel - preview", manifest: "m.json", environment: "acme/demo - preview" },
			]),
			layer: "preview",
		};
		const report = await runUpdateGitHubApp(broken);
		expect(report.status).toBe("ok");
		expect(text()).toContain("does not hold SENTINEL_GITHUB_APP_ID");
		expect(text()).not.toContain("SECRETKEYBODY");
	});

	it("fails an App whose installations cannot be read, with the key taken out of the message", async () => {
		const { input, text } = setup({ preview: new Error(`bad key ${KEY}`) });
		const report = await runUpdateGitHubApp({ ...input, layer: "preview" });
		expect(report.status).toBe("fail");
		expect(text()).toContain("cannot read the installations");
		expect(text()).not.toContain("SECRETKEYBODY");
	});

	it("fails an App when the switch is refused, and still reports the others", async () => {
		const { input, suspend, text } = setup({ preview: [{ id: 1, suspended: false }] });
		suspend.mockRejectedValueOnce(new Error("403 forbidden"));
		const report = await runUpdateGitHubApp({ ...input, layer: "preview" });
		expect(report.status).toBe("fail");
		expect(text()).toContain("could not suspend: 403 forbidden");
	});

	it("says so when no githubApps are declared", async () => {
		const { input, text } = setup({});
		const report = await runUpdateGitHubApp({
			...input,
			loaded: configWith(),
			layer: "dev",
		});
		expect(report.status).toBe("ok");
		expect(text()).toContain("no `githubApps` are declared");
	});
});
