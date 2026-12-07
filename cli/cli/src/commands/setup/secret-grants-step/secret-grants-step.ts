import type { SecretGrantOutcome } from "../../../plugin/index.js";
import { describeProviderError } from "../describe-provider-error/describe-provider-error.js";
import type { SetupStepResult } from "../run-step/index.js";
import type { SecretGrantsStepInput } from "./secret-grants-step.type.js";

const OUTCOME_MESSAGE: Record<SecretGrantOutcome, string> = {
	granted: "added this repository to its readers",
	already: "this repository could already read it",
	"not-selected": "readable by every repository or every private one, so there is no list to join",
	missing: "no such organization secret",
};

/**
 * `holocron setup`'s step for the organization secrets a repository reads but another repository's sync writes
 * (`repo.secrets.grant`, #3093): add this repository to each secret's readers through `Secrets.grantSecretAccess`. A
 * repository made from a template is not among the readers an organization secret named when it was written, so its
 * `publish-wiki` and `deploy-docs` had no token. Names only: no value is read or written, and a secret that is not
 * `selected` or does not exist is a skip row, never made readable by more. A refusal (the token lacks the
 * organization's secrets permission) is a fail row naming the provider's answer. Nothing declared, no steps.
 */
export async function secretGrantsStep(input: SecretGrantsStepInput): Promise<SetupStepResult[]> {
	const grants = input.grants ?? [];
	if (grants.length === 0) return [];
	const { loader, dryRun } = input;
	const skipAll = (message: string): SetupStepResult[] =>
		grants.map((g) => ({ capability: "secrets", step: `read ${g.org} secrets`, status: "skip", message }));
	if (!loader.has("secrets")) return skipAll("no `secrets` provider");
	const secrets = loader.get("secrets");
	if (!secrets.grantSecretAccess) {
		return skipAll(`secrets provider (${secrets.providerName}) cannot add a repository to a secret's readers`);
	}
	const results: SetupStepResult[] = [];
	for (const grant of grants) {
		const step = `read ${grant.org} secrets`;
		if (dryRun) {
			results.push({
				capability: "secrets",
				step,
				status: "dry-run",
				message: `would let this repository read ${grant.keys.join(", ")}`,
			});
			continue;
		}
		try {
			const outcome = await secrets.grantSecretAccess(grant.org, grant.keys);
			for (const key of grant.keys) {
				const o = outcome[key] ?? "missing";
				results.push({
					capability: "secrets",
					step: `read ${grant.org} secret ${key}`,
					status: o === "granted" || o === "already" ? "ok" : "skip",
					message: OUTCOME_MESSAGE[o],
				});
			}
		} catch (err) {
			results.push({ capability: "secrets", step, status: "fail", message: describeProviderError(err) });
		}
	}
	return results;
}
