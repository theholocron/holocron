import type { ParsedTokenArgs } from "@theholocron/kyber/secrets";

import type { TokenFileFs } from "../agent-token-file/agent-token-file.type.js";
import type { ReadAgentEntriesDeps } from "../read-agent-entries/read-agent-entries.type.js";

/** What the real ports of `holocron start agent` are built from. */
export interface StartAgentContext {
	/** The directory the command ran in. */
	cwd: string;
	/** The `--token` values, as `tokenContext()` parses them. */
	tokens: ParsedTokenArgs;
	/** `--org`, when given. */
	org?: string;
}

/** The parts of the machine the real ports use, replaceable in a test. Every one defaults to the real thing. */
export interface StartAgentMachine {
	env?: Record<string, string | undefined>;
	home?: string;
	fs?: TokenFileFs;
	/** Reads the repository's Environment name for a layer word, from its `origin` remote. */
	environmentFor?: (layer: string, cwd: string) => Promise<string>;
	readDeps?: ReadAgentEntriesDeps;
}
