/** What `lstat` says about one path: what kind of thing it is, who owns it and who may use it. */
export interface TokenFileStat {
	isFile(): boolean;
	isDirectory(): boolean;
	isSymbolicLink(): boolean;
	/** The file mode, including the permission bits. */
	mode: number;
	/** The owner's user id. */
	uid: number;
}

/** The file system and the person, as {@link readAgentToken} sees them. Every one is replaced by a fake in a test. */
export interface TokenFileFs {
	/** `process.platform`: the file's mode means nothing on Windows. */
	platform: string;
	/** The running user's id (`process.getuid()`); `undefined` where there is none. */
	uid: number | undefined;
	/** `lstat` of a path (no link followed), or `undefined` when nothing is there. */
	lstat(path: string): TokenFileStat | undefined;
	/** The file's text. */
	readFile(path: string): string;
}

/** What reading the Service Account's token file gave. The reason never carries the token. */
export type AgentTokenResult =
	{ status: "ok"; path: string; token: string } | { status: "fail"; path: string; reason: string };
