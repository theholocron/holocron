/** The part of Prettier's API `holocron` uses, so the CLI needs no dependency on Prettier or its types. */
export interface PrettierApi {
	format(source: string, options: Record<string, unknown>): Promise<string> | string;
	resolveConfig(
		filePath: string,
		options?: { editorconfig?: boolean }
	): Promise<Record<string, unknown> | null> | Record<string, unknown> | null;
	getFileInfo(
		filePath: string,
		options?: { ignorePath?: string | string[]; withNodeModules?: boolean }
	):
		| Promise<{ ignored: boolean; inferredParser: string | null }>
		| { ignored: boolean; inferredParser: string | null };
}
