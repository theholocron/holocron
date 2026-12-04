import type { RemoteFetch } from "./doctor-ci.type.js";

const TIMEOUT_MS = 10_000;

/** Reads a public URL with `fetch` and a timeout; a request that fails is status 0, never a throw. */
export const fetchText: RemoteFetch = async (url) => {
	/* v8 ignore start -- the real network; the rows are tested with an injected reader */
	try {
		const res = await fetch(url, {
			headers: { accept: "application/vnd.github+json", "user-agent": "holocron-doctor-ci" },
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		return { status: res.status, text: await res.text() };
	} catch {
		return { status: 0, text: "" };
	}
	/* v8 ignore stop */
};
