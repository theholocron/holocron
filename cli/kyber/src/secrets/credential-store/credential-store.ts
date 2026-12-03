/**
 * The variables the `credentials` providers returned, kept for the life of the process.
 *
 * The plugin loader reads each provider once (`setCredentials`), and the token resolvers look a token up here
 * (`getCredential`) after the flag and the process environment and before the keyring. It is in memory only: the
 * values were already in this process when the provider returned them, and nothing here writes them anywhere.
 *
 * A source is one provider's answer for one environment. They are kept in the order they were set, which is the
 * order `holocron.config` lists the providers, and the first source that has a value wins.
 */

const sources = new Map<string, Record<string, string>>();

/** Fills not run yet, by key, in the order they were deferred. */
const pending = new Map<string, () => void>();

/** Keys whose fill has run (or started), so a second loader in the same process does not defer it again. */
const ran = new Set<string>();

/** Remember `variables` as what the source `source` returned. Setting a source again replaces its variables. */
export function setCredentials(source: string, variables: Record<string, string>): void {
	sources.set(source, variables);
}

/**
 * Whether the source `source` has been read already, or a fill under that key is waiting or has run, so a second
 * loader in the same process does not read it again.
 */
export function hasCredentials(source: string): boolean {
	return sources.has(source) || pending.has(source) || ran.has(source);
}

/**
 * Put off reading a source until a lookup needs it. `fill` calls {@link setCredentials} for what it reads and must
 * not throw (it records its own failure). It is synchronous because the token resolvers are: they run inside
 * plugin code that cannot wait. It runs once, on the first lookup that no source already read can answer, so a
 * command that asks for no token never reads one. Deferring a key again, or one that has run, does nothing.
 */
export function deferCredentials(key: string, fill: () => void): void {
	if (hasCredentials(key)) return;
	pending.set(key, fill);
}

/**
 * The first non-empty value for any of `names`, from the first source that has one. Sources are tried in the order
 * they were set; within a source the names are tried in the order given (the project's own variable name before the
 * vendor's). `undefined` when no source has one.
 */
export function getCredential(...names: string[]): string | undefined {
	return findCredential(...names)?.value;
}

/** A value found in the store, with the source that had it and the name it was found under. */
export interface FoundCredential {
	/** The value. A secret: callers must not print it. */
	value: string;
	/** The source that returned it, as it was given to {@link setCredentials} (for example `1password:Holocron`). */
	source: string;
	/** Which of the names asked for had it. */
	name: string;
}

/** Like {@link getCredential}, but also says which source and which name the value came from, for a report. */
export function findCredential(...names: string[]): FoundCredential | undefined {
	const found = search(names);
	if (found || pending.size === 0) return found;
	// Nothing already read has it: run the deferred fills, all of them in the order they were deferred, once. They are
	// taken out first so a lookup made while one runs cannot start it again.
	const fills = [...pending];
	pending.clear();
	for (const [key, fill] of fills) {
		ran.add(key);
		fill();
	}
	return search(names);
}

function search(names: string[]): FoundCredential | undefined {
	for (const [source, variables] of sources) {
		for (const name of names) {
			const value = variables[name];
			if (value) return { value, source, name };
		}
	}
	return undefined;
}

/** Forget every source. For tests, and for a process that wants the next load to read the providers again. */
export function clearCredentials(): void {
	sources.clear();
	pending.clear();
	ran.clear();
}
