import type { ResolvedHolocronConfig } from "../../config/index.js";
import type { Source, SourceRequiredChecks } from "../../plugin/index.js";

/** What {@link resolveRequiredChecks} reads. */
export interface ResolveRequiredChecksInput {
	/** The `source` provider; only its ruleset reads are used, and either may be missing. */
	source: Partial<Pick<Source, "listRulesets" | "getRulesetDetail">>;
	/** The repo's resolved config, for the fallback list. */
	config: ResolvedHolocronConfig;
}

/** The required checks of a repo, and which source they came from. */
export interface ResolvedRequiredChecks {
	/** The checks that must be green, in the form `Source.getPullRequestChecks()` takes. */
	required: SourceRequiredChecks;
	/** `ruleset` when the live ruleset gave the list, `config` when the checkout's own list was used instead. */
	from: "ruleset" | "config";
	/** Why the live ruleset was not used; set only when `from` is `config`. A row can print it. */
	why?: string;
}
