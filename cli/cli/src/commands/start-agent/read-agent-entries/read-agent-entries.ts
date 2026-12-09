import { resolveEntry } from "../../../config/index.js";
import type { EnvironmentEntry, ReadAgentEntriesDeps, ReadAgentEntriesInput } from "./read-agent-entries.type.js";

/**
 * The vault used when the config declares none. The `agent` Environment is a 1Password Environment read with a
 * 1Password Service Account (spec `tech-agent-secrets`), so a repo need not say so again in `providers` (holocron#3152).
 */
const DEFAULT_VAULT = "1password";

/** The variables set for one read and put back after it. */
const SET_FOR_THE_READ = ["OP_SERVICE_ACCOUNT_TOKEN", "HOLOCRON_ENVIRONMENT", "ENVIRONMENT"] as const;

/**
 * Reads the `agent` Environment's entries, in memory, with the Service Account's token (spec `tech-agent-secrets`).
 *
 * `OP_SERVICE_ACCOUNT_TOKEN` is in the process environment only while this runs, which is how the `op` the vault plugin
 * starts finds it (never an argument), and `HOLOCRON_ENVIRONMENT=agent` is set with it so the credentials chain this
 * process loads reads `- agent` and nothing of a person's. Both are put back, or removed, in a `finally`, so a throw
 * cannot leave the token behind, and the agent's process is started afterwards with an environment built apart from this
 * one. Nothing read is printed or logged.
 *
 * @param input - The Environment, the token and where the command ran.
 * @param deps - The process environment, the config and the plugin loader, replaceable in a test.
 * @returns The entries, each with whether the vault says its value is concealed.
 * @throws {Error} When no `vault` provider can list an Environment, or when the read itself does not work.
 */
export async function readAgentEntries(
	input: ReadAgentEntriesInput,
	deps: ReadAgentEntriesDeps
): Promise<EnvironmentEntry[]> {
	const before = Object.fromEntries(SET_FOR_THE_READ.map((name) => [name, deps.env[name]]));
	deps.env["OP_SERVICE_ACCOUNT_TOKEN"] = input.token;
	// Both names, as `holocron dev` sets them: `HOLOCRON_ENVIRONMENT` is read first and the bare one is its fallback.
	deps.env["HOLOCRON_ENVIRONMENT"] = "agent";
	deps.env["ENVIRONMENT"] = "agent";
	try {
		const loaded = await deps.loadConfig(input.cwd);
		deps.applyResolvedConfig({ ...(input.org ? { org: input.org } : {}) }, loaded.resolved);
		// A copy with the default vault when none is declared: the loaded config itself is left as the repo wrote it.
		const declared = loaded.resolved.providers?.vault;
		const resolved = declared
			? loaded.resolved
			: {
					...loaded.resolved,
					providers: { ...loaded.resolved.providers, vault: resolveEntry("vault", DEFAULT_VAULT) },
				};
		const loader = deps.makeLoader(resolved, {
			repoRoot: input.cwd,
			dryRun: false,
			...input.tokens,
			...(input.org ? { org: input.org } : {}),
		});
		await loader.load();
		const vault = loader.has("vault") ? loader.get("vault") : undefined;
		if (!vault) {
			// `load()` skips a plugin it cannot import without a word, so say which package and where it comes from.
			const entry = resolved.providers?.vault;
			const packageName =
				entry?.cardinality === "single" ? entry.tuple.packageName : entry?.tuples[0]?.packageName;
			throw new Error(
				declared
					? `the \`vault\` provider could not be loaded, so there is nothing to read the agent Environment with: is ${packageName} installed?`
					: `no \`vault\` provider is declared, so the agent Environment is read through 1Password, whose plugin could not be loaded: add ${packageName} to \`catalogs.holocron\` in pnpm-workspace.yaml and to the root devDependencies (a repo made from a template has it), or declare another \`vault\` provider`
			);
		}
		if (!vault.readEnvironmentEntries) {
			throw new Error(`the \`${vault.providerName}\` vault cannot list an Environment's entries`);
		}
		return await vault.readEnvironmentEntries(input.environment);
	} finally {
		for (const name of SET_FOR_THE_READ) {
			const value = before[name];
			if (value === undefined) delete deps.env[name];
			else deps.env[name] = value;
		}
	}
}
