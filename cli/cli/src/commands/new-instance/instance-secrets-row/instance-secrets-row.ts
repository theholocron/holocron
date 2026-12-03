import type { CheckRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { runDoctorSecrets } from "../../doctor-secrets/index.js";
import type { InstanceSecretsRowInput } from "./instance-secrets-row.type.js";

/**
 * The third read-back of `holocron new instance`: what `doctor secrets` says the instance's deployment would receive from
 * the Environment (its `deploy-<environment>` row, names only). `doctor secrets` has no `preview` environment of its own,
 * but its `prod` run lists a row for every `repo.secrets.deploy` entry, the preview layer's included, so the run asks for
 * that and keeps the one row. Nothing is printed and no value is read into a row.
 */
export async function instanceSecretsRow(input: InstanceSecretsRowInput): Promise<CheckRow> {
	const id = `deploy-${input.environment}`;
	try {
		const report = await runDoctorSecrets({
			loaded: input.loaded,
			context: input.context,
			environments: ["prod"],
			only: "secrets",
			print: () => undefined,
			...(input.loader ? { loader: input.loader } : {}),
		});
		return (
			report.rows.find((row) => row.id === id) ?? {
				id: "instance:secrets",
				title: "the deployment receives its keys",
				status: "skip",
				detail: `\`repo.secrets.deploy\` has no entry for ${input.environment}`,
				problems: [],
			}
		);
	} catch (err) {
		return {
			id: "instance:secrets",
			title: "the deployment receives its keys",
			status: "fail",
			detail: `doctor secrets could not run: ${errorMessage(err)}`,
			problems: [],
		};
	}
}
