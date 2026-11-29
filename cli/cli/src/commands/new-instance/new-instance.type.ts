import type { ParsedTokenArgs } from "@theholocron/kyber/secrets";

import type {
	NewInstanceDeps,
	NewInstanceResult,
	RunNewInstanceInput,
} from "./run-new-instance/run-new-instance.type.js";

/** What the real seams of `new instance` are built from: where it ran, what it may write and who it speaks as. */
export interface InstanceSeamContext {
	/** The directory the command ran in (the repo root or an app folder). */
	cwd: string;
	dryRun: boolean;
	/** The `--token` values, as `tokenContext()` parses them. */
	tokens: ParsedTokenArgs;
	org?: string;
	print: (line: string) => void;
}

/** The collaborators of {@link newInstance}; the real ones are the defaults of the command, tests pass fakes. */
export interface NewInstanceIo {
	/** Builds the real seams from the context. */
	createDeps: (context: InstanceSeamContext) => NewInstanceDeps;
	/** The orchestrator. Defaults to `runNewInstance`. */
	run?: (input: RunNewInstanceInput) => Promise<NewInstanceResult>;
}
