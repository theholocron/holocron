export interface FormatGeneratedTextInput {
	/** The checkout the file is written into (the git root), where Prettier looks for its config and ignore files. */
	root: string;
	/** Relative to `root`, `/`-separated. */
	path: string;
	/** What the generator produced. */
	content: string;
}
