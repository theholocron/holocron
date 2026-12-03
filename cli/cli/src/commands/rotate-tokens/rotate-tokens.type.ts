import type { CheckRow } from "@theholocron/kyber/ui";

import type { LoadedConfig } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { DoctorTokensReport, RunDoctorTokensInput } from "../doctor-tokens/index.js";
import type { ProviderTokenReport, RunProviderTokenInput } from "../provider/provider-token/index.js";
import type { ReadLayerTokenIdInput, TokenIdResult } from "../token-id/index.js";

export interface RunRotateTokensInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** Only the tokens held in these layers. Default: every layer. */
	layers?: string[];
	/** Skip the question (required without a terminal). */
	yes?: boolean;
	/** Defaults to a loader over the config, with the workspace's own providers. */
	loader?: PluginLoader;
	print?: (line: string) => void;
	/** Asks the question; absent without a terminal, which then needs `yes`. */
	confirm?: (message: string) => Promise<boolean>;
	/** Test seam: the check that finds what is due. Defaults to `runDoctorTokens()` with its output silenced. */
	doctor?: (input: RunDoctorTokensInput) => Promise<DoctorTokensReport>;
	/** Test seam: reads the vendor's id of the token a layer holds. Defaults to `readLayerTokenId()`. */
	readId?: (input: ReadLayerTokenIdInput) => Promise<TokenIdResult>;
	/** Test seam: makes one token. Defaults to `runProviderToken()`. */
	mint?: (input: RunProviderTokenInput) => Promise<ProviderTokenReport>;
}

/** How a `rotate tokens` run ended. */
export interface RotateTokensReport {
	/** `fail` when a row failed (a token that is due and cannot be replaced, or a replacement that failed), `cancelled` when the person said no, `dry-run` after the plan, else `ok`. */
	status: "ok" | "fail" | "cancelled" | "dry-run";
	/** What was found and done, one row per token and step. Never carries a token's value. */
	rows: CheckRow[];
}
