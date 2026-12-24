// Errors that adapters throw so commands and the entry point can produce useful CLI output.

/** Raised when an upstream API returns a non-success response (or cannot be reached: status 0). */
export class ProviderApiError extends Error {
	constructor(
		public readonly provider: string,
		public readonly status: number,
		public readonly body: string,
		message?: string
	) {
		super(message ?? `${provider} API error ${status}: ${body}`);
		this.name = "ProviderApiError";
	}
}

/** Raised when a requested resource does not exist. */
export class NotFoundError extends Error {
	constructor(resource: string, identifier: string) {
		super(`${resource} not found: ${identifier}`);
		this.name = "NotFoundError";
	}
}

/** Raised when the environment variable an adapter needs is not set. */
export class MissingConfigError extends Error {
	constructor(
		public readonly variable: string,
		public readonly forAdapter: string
	) {
		super(`Missing required env var "${variable}" for the ${forAdapter} adapter`);
		this.name = "MissingConfigError";
	}
}
