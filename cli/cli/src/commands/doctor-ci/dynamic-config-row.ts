import type { CheckRow } from "@theholocron/kyber/ui";

import { PluginLoader } from "../../plugin/index.js";
import { readDynamicConfig } from "../read-dynamic-config/index.js";
import type { RunDoctorCiInput } from "./doctor-ci.type.js";

const ID = "dynamic-config";
const TITLE = "CircleCI dynamic configuration is on";

/**
 * The `dynamic-config` row of a `side-by-side` CircleCI config (#3198): with the project setting off, its setup
 * workflow runs nothing, a cutover included. No row, and no call, for any other config. It only reads; what cannot be
 * read is a skip with the reason.
 */
export async function dynamicConfigRow(input: RunDoctorCiInput): Promise<CheckRow[]> {
	const config = input.loaded.resolved;
	const loadedLoader = async () => {
		const loader = input.loader ?? new PluginLoader(config, input.context);
		await loader.load();
		return loader;
	};
	const read = await readDynamicConfig(config, loadedLoader, input.context.cliTokens?.circleci);
	if (read === undefined) return [];
	const row = (status: CheckRow["status"], detail: string, problems: string[] = []): CheckRow[] => [
		{ id: ID, title: TITLE, status, detail, problems },
	];
	if (read.state === "unknown") return row("skip", read.reason);
	if (read.state === "on") return row("ok", "advanced.setup_workflows is true");
	return row("fail", "advanced.setup_workflows is false", [
		"the setup workflow of .circleci/config.yml runs nothing, a cutover included: run `holocron setup`, or turn on 'Enable dynamic config using setup workflows' in Project Settings, Advanced",
	]);
}
