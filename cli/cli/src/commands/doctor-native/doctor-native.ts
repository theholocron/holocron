/**
 * `holocron doctor native` — what is missing on this machine for the apps the `native` provider builds?
 *
 * Read-only: the provider's `check()` runs only commands that report and changes nothing, and nothing is sent anywhere.
 * The rows are the provider's own (for Apple: Xcode and its version, the license, `xcodegen` when an app generates its
 * project with it, a simulator for each platform, the files an app requires and a signing identity). A repository with
 * no `native` provider or no app of it, or a machine that cannot run the tools, is a skip with the reason, not a failure.
 */

import { dirname } from "node:path";

import {
	type CheckRow,
	describeError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { getLogger } from "../../observability/logger/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../plugin/index.js";
import { nativeApps } from "../native-app/index.js";
import type { DoctorNativeReport, RunDoctorNativeInput } from "./doctor-native.type.js";

const skip = (detail: string): CheckRow => ({ id: "native", title: "native", status: "skip", detail, problems: [] });

export async function runDoctorNative(input: RunDoctorNativeInput): Promise<DoctorNativeReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const resolved = input.loaded.resolved;
	const apps = nativeApps(resolved, dirname(input.loaded.filepath));

	let rows: CheckRow[];
	if (resolved.providers.native === undefined) {
		rows = [skip("no `native` provider is configured in holocron.config.ts")];
	} else if (apps.length === 0) {
		rows = [skip("no app of the `native` provider is declared in `apps`")];
	} else {
		/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
		const loader = input.loader ?? new PluginLoader(resolved, input.context);
		await loader.load();
		assertPluginsResolvable(loader, "doctor native");
		if (!loader.has("native")) {
			const failure = loader.loadFailures().find((f) => f.key === "native");
			rows = [
				skip(
					failure
						? `\`${failure.provider}\` failed to load: ${describeError(failure.error)}`
						: "the `native` provider did not load"
				),
			];
		} else {
			try {
				const checks = await loader.get("native").check(apps);
				rows = checks.map((check) => ({
					id: check.id,
					title: check.id,
					status: check.status,
					detail: check.detail,
					problems: [...(check.problems ?? [])],
				}));
			} catch (error) {
				rows = [skip(`could not check: ${describeError(error)}`)];
			}
		}
	}

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);
	const status = summary.fail > 0 ? "fail" : summary.ok === 0 ? "skip" : "ok";
	logger.info({ ...summary, status }, "doctor native");
	return {
		status,
		rows,
		summary,
		...(status === "skip" ? { reason: rows.map((r) => r.detail).join("; ") } : {}),
	};
}
