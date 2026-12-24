import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/*
 * Two entries, as `exports` in package.json says: the components (`.`) and the cookie and system-scheme helpers
 * (`./prefs`), which import no UI library, so a server component can read the cookie without loading Tamagui.
 *
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: {
				index: path.resolve(import.meta.dirname, "src/index.ts"),
				prefs: path.resolve(import.meta.dirname, "src/prefs.ts"),
			},
			// `.cjs`, because this package is `"type": "module"`: a `.js` file would be read as ES module syntax.
			fileName: (format, name) => (format === "es" ? `${name}.es.js` : `${name}.cjs`),
			formats: ["es", "cjs"],
		},
		rollupOptions: {
			// Externalize the peer dependencies and everything they ship under a subpath (`react/jsx-runtime`).
			external: [/^react(\/.*)?$/, /^react-dom(\/.*)?$/, /^tamagui(\/.*)?$/, /^@tamagui\//, /^@theholocron\//],
		},
	},
	plugins: [react()],
	// Tamagui reads `process.env`, which a browser does not have (the library build leaves `tamagui` external).
	define: tamaguiDefine,
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
});
