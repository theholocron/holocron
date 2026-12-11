// Replaced by the build (`tsdown.config.ts`) with the commit the bundle was built from; unset when run from source.
declare const __SENTINEL_COMMIT__: string | undefined;

/** The commit this build was made from, or `unknown`. */
export const BUILD_COMMIT: string = typeof __SENTINEL_COMMIT__ === "string" ? __SENTINEL_COMMIT__ : "unknown";

/**
 * Answers `GET /api/health`. It is served from the same bundle as the webhook, so a build that cannot start answers no
 * health request either.
 *
 * @param request - The incoming request.
 * @returns `200` with `{ status: "ok", commit }`, or `405` for anything but a `GET`.
 */
export function handleHealthRequest(request: Request): Response {
	if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

	return Response.json({ status: "ok", commit: BUILD_COMMIT }, { headers: { "cache-control": "no-store" } });
}
