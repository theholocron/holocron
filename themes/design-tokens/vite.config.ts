import * as path from "node:path";

import { defineConfig } from "vite";

const NAME = "design-tokens";

/*
 * Plain data and no UI library, so there is nothing to externalize.
 *
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			// Two entries: the tokens, and the packs behind `/packs`, so a consumer of the default never loads the packs.
			entry: {
				[NAME]: path.resolve(__dirname, "src/index.ts"),
				packs: path.resolve(__dirname, "src/packs/index.ts"),
			},
			// The package is `"type": "module"`, so the CommonJS build must not end in `.js`.
			fileName: (format, entryName) => (format === "es" ? `${entryName}.es.js` : `${entryName}.cjs`),
			formats: ["es", "cjs"],
		},
	},
	publicDir: false,
});
