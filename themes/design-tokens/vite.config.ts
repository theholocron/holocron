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
			entry: path.resolve(__dirname, "src/index.ts"),
			// The package is `"type": "module"`, so the CommonJS build must not end in `.js`.
			fileName: (format) => (format === "es" ? `${NAME}.es.js` : `${NAME}.cjs`),
			formats: ["es", "cjs"],
			name: NAME,
		},
	},
	publicDir: false,
});
