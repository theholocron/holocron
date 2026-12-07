import { describe, expect, it, vi } from "vitest";

import type { PluginLoader, SecretGrantOutcome, Secrets } from "../../../plugin/index.js";
import { secretGrantsStep } from "./secret-grants-step.js";

function loaderOf(secrets: Partial<Secrets> | undefined): PluginLoader {
	return {
		has: (key: string) => key === "secrets" && secrets !== undefined,
		get: () => secrets,
	} as unknown as PluginLoader;
}

const grants = [{ org: "theholocron", keys: ["HOLOCRON_FERN_TOKEN", "HOLOCRON_CLOUDFLARE_TOKEN"] }];

describe("secretGrantsStep", () => {
	it("makes no step when nothing is declared", async () => {
		expect(await secretGrantsStep({ grants: undefined, loader: loaderOf(undefined), dryRun: false })).toEqual([]);
		expect(await secretGrantsStep({ grants: [], loader: loaderOf(undefined), dryRun: false })).toEqual([]);
	});

	it("adds the repository to each secret and says what each did", async () => {
		const grant = vi.fn(async (): Promise<Record<string, SecretGrantOutcome>> => ({
			HOLOCRON_FERN_TOKEN: "granted",
			HOLOCRON_CLOUDFLARE_TOKEN: "not-selected",
		}));
		const steps = await secretGrantsStep({
			grants,
			loader: loaderOf({ providerName: "github", grantSecretAccess: grant }),
			dryRun: false,
		});
		expect(grant).toHaveBeenCalledWith("theholocron", ["HOLOCRON_FERN_TOKEN", "HOLOCRON_CLOUDFLARE_TOKEN"]);
		expect(steps.map((s) => [s.step, s.status])).toEqual([
			["read theholocron secret HOLOCRON_FERN_TOKEN", "ok"],
			["read theholocron secret HOLOCRON_CLOUDFLARE_TOKEN", "skip"],
		]);
	});

	it("treats a name the provider did not answer as missing", async () => {
		const steps = await secretGrantsStep({
			grants,
			loader: loaderOf({
				providerName: "github",
				grantSecretAccess: async () => ({ HOLOCRON_FERN_TOKEN: "already" }),
			}),
			dryRun: false,
		});
		expect(steps.map((s) => s.status)).toEqual(["ok", "skip"]);
		expect(steps[1]?.message).toBe("no such organization secret");
	});

	it("writes nothing on a dry run", async () => {
		const grant = vi.fn();
		const steps = await secretGrantsStep({
			grants,
			loader: loaderOf({ providerName: "github", grantSecretAccess: grant }),
			dryRun: true,
		});
		expect(grant).not.toHaveBeenCalled();
		expect(steps.map((s) => s.status)).toEqual(["dry-run"]);
	});

	it("skips with a reason when there is no provider or it cannot grant", async () => {
		const none = await secretGrantsStep({ grants, loader: loaderOf(undefined), dryRun: false });
		expect(none.map((s) => s.status)).toEqual(["skip"]);
		const cannot = await secretGrantsStep({ grants, loader: loaderOf({ providerName: "x" }), dryRun: false });
		expect(cannot[0]?.message).toMatch(/cannot add a repository/);
	});

	it("fails with the provider's answer when GitHub refuses", async () => {
		const steps = await secretGrantsStep({
			grants,
			loader: loaderOf({
				providerName: "github",
				grantSecretAccess: async () => {
					throw new Error("Resource not accessible by personal access token");
				},
			}),
			dryRun: false,
		});
		expect(steps.map((s) => s.status)).toEqual(["fail"]);
		expect(steps[0]?.message).toMatch(/not accessible/);
	});
});
