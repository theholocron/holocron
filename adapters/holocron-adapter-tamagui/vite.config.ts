import * as path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/*
 * Two entries, as `exports` in package.json says: the configuration and provider (`.`) and the Vite `define` (`./vite`).
 *
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: {
				index: path.resolve(__dirname, "src/index.ts"),
				vite: path.resolve(__dirname, "src/vite.ts"),
			},
			// The package is `"type": "module"`, so the CommonJS build must not end in `.js`.
			fileName: (format, name) => (format === "es" ? `${name}.es.js` : `${name}.cjs`),
			formats: ["es", "cjs"],
		},
		rollupOptions: {
			// Everything it depends on or peers on stays out of the bundle, the JSX runtime included.
			external: [/^react(\/.*)?$/, /^tamagui(\/.*)?$/, /^@tamagui\//, /^@theholocron\//],
		},
	},
	plugins: [react()],
	publicDir: false,
});
