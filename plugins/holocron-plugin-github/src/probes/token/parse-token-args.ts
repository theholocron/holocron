/** What follows `probe github token`: the layer and the declared token the CLI is checking. */
export interface TokenProbeArgs {
	/** `--layer <word>`, passed by the CLI when `--environment` named a layer (`ci`, `dev`); the token is then checked against that layer. */
	layer?: string;
	/** `--token-name <VAR>`, passed by the CLI with `--environment` (or typed): the declared token being checked, so the layer's expectations are that token's own. */
	tokenName?: string;
	/** `--check-write`: also try the safe no-op write of a permission that has one, so a pass can say `write` and not only `read`. */
	checkWrite?: true;
}

/** Reads the words after the probe name: `--layer <word>` and `--token-name <VAR>` in either spelling, and the bare `--check-write`. */
export function parseTokenArgs(args: readonly string[]): TokenProbeArgs {
	let layer: string | undefined;
	let tokenName: string | undefined;
	let checkWrite = false;
	for (let i = 0; i < args.length; i++) {
		const arg = args[i]!;
		if (arg === "--layer") layer = args[++i];
		else if (arg.startsWith("--layer=")) layer = arg.slice("--layer=".length);
		else if (arg === "--token-name") tokenName = args[++i];
		else if (arg.startsWith("--token-name=")) tokenName = arg.slice("--token-name=".length);
		else if (arg === "--check-write") checkWrite = true;
	}
	return { ...(layer ? { layer } : {}), ...(tokenName ? { tokenName } : {}), ...(checkWrite ? { checkWrite } : {}) };
}
