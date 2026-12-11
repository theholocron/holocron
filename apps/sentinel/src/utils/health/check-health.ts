/** What {@link checkHealth} asks, and the seams a test replaces. */
export interface CheckHealthInput {
	/** The origin that serves production, such as `https://sentinel.example.dev`. */
	url: string;
	/** The commit that was just deployed. */
	commit: string;
	/** Tries before giving up, since a domain takes a moment to move to a new deployment. Default 24. */
	attempts?: number;
	/** Wait between tries, in milliseconds. Default 5000. */
	delayMs?: number;
	fetch?: typeof fetch;
	sleep?: (ms: number) => Promise<void>;
}

/** Whether the deployed commit is the one being served, and why not. */
export interface CheckHealthResult {
	ok: boolean;
	message: string;
}

/**
 * Asks production which commit it serves until it names the one just deployed. A deploy that succeeds can still ship a
 * build that crashes on every request, or one the domain never moves to (after a rollback); both fail here.
 *
 * @param input - Where to ask and what to expect.
 * @returns `ok` once the commit is served, otherwise the last thing seen.
 */
export async function checkHealth(input: CheckHealthInput): Promise<CheckHealthResult> {
	const attempts = input.attempts ?? 24;
	const delayMs = input.delayMs ?? 5000;
	const request = input.fetch ?? fetch;
	const sleep = input.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
	const endpoint = new URL("/api/health", input.url).href;

	let seen = "no answer";
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const response = await request(endpoint, { signal: AbortSignal.timeout(10_000) });
			if (!response.ok) {
				seen = `HTTP ${response.status}: the build serving it cannot handle requests`;
			} else {
				const { commit } = (await response.json()) as { commit?: string };
				if (commit === input.commit) return { ok: true, message: `${endpoint} serves ${commit}` };
				seen = `it serves ${commit ?? "an unnamed commit"}, not ${input.commit}: the new deployment is not live (after a rollback it has to be promoted)`;
			}
		} catch (error) {
			seen = error instanceof Error ? error.message : String(error);
		}
		if (attempt < attempts) await sleep(delayMs);
	}

	return { ok: false, message: `${endpoint} failed its health check: ${seen}` };
}
