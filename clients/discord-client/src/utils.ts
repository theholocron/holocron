/** Options for `createDiscordClient`. */
export interface DiscordClientOptions {
	/** Override base URL for testing. Defaults to https://discord.com/api/v10. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Override the wait between a 429 and its retry, for testing. Defaults to a real timer. */
	sleep?: (ms: number) => Promise<void>;
}

export const DEFAULT_BASE_URL = "https://discord.com/api/v10";
