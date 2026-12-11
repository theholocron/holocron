/**
 * Vercel Function entry point for `GET /api/health`, which the production deploy asks after it finishes. It imports the
 * same `../dist/index.mjs` as `webhook.mjs`, so a build that cannot start fails here too.
 */

import { handleHealthRequest } from "../dist/index.mjs";

export default {
	fetch(request) {
		return handleHealthRequest(request);
	},
};
