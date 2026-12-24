/** A live spec fetched into a temporary file. */
export interface FetchedSpec {
	/** The file Spectral reads. */
	path: string;
	/** Delete the file; never throws. */
	cleanup: () => void;
}

/** Seams for tests. */
export interface FetchSpecDeps {
	/** Defaults to the global `fetch`. */
	fetch?: typeof fetch;
	/** Defaults to `process.env`. */
	env?: NodeJS.ProcessEnv;
}
