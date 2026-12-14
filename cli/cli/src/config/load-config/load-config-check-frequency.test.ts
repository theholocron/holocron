import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { loadConfig } from "../config-system.js";

const ROOT = fileURLToPath(new URL("../../../../../", import.meta.url));
const APPS = ["", "apps/sentinel/", "apps/comlink/"];

/** The remote the layers are derived from; the real checkout's `origin` is never read. */
const gitExec = async () => "https://github.com/theholocron/holocron.git";

/** Checkly's fixed frequency values, in minutes (`@theholocron/checkly-client`, `ApiCheckInput.frequency`). */
const CHECKLY_FREQUENCIES = [0, 1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440];

/** The monthly runs of one check at `frequency` minutes, over a 30 day month. */
const runsPerMonth = (frequency: number) => (30 * 24 * 60) / frequency;

/** The checks each config declares for its `monitoring` provider. */
async function declaredChecks(): Promise<{ name: string; frequency?: number }[]> {
	const checks: { name: string; frequency?: number }[] = [];
	for (const app of APPS) {
		const { resolved } = await loadConfig(`${ROOT}${app}`, { gitExec });
		const monitoring = resolved.providers.monitoring as unknown as {
			tuple?: { options?: { checks?: { name: string; frequency?: number }[] } };
		};
		checks.push(...(monitoring.tuple?.options?.checks ?? []));
	}
	return checks;
}

describe("the Checkly checks' frequency (#3283)", () => {
	it("is declared on every check, so none runs at Checkly's default of every 10 minutes", async () => {
		const checks = await declaredChecks();
		expect(checks.map((check) => check.name).sort()).toEqual([
			"Comlink relay signature verification",
			"Comlink relay uptime",
			"Docs",
			"Sentinel webhook signature verification",
			"Sentinel webhook uptime",
		]);
		const rejected = checks
			.filter((check) => check.frequency === undefined || !CHECKLY_FREQUENCIES.includes(check.frequency))
			.map((check) => check.name);
		expect(rejected).toEqual([]);
	});

	it("keeps the account under the free plan's 10,000 runs a month, with room for a check or two more", async () => {
		const checks = await declaredChecks();
		const runs = checks.reduce((sum, check) => sum + runsPerMonth(check.frequency!), 0);
		expect(runs).toBeLessThan(8_000);
	});
});
