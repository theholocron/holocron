import * as path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: {
				index: path.resolve(__dirname, "src/index.ts"),
				// The Tamagui entry (`@theholocron/icon-component/tamagui`); the main entry never imports it.
				tamagui: path.resolve(__dirname, "src/tamagui/index.ts"),
				// The React Native entry (`@theholocron/icon-component/native`); the main entry never imports it.
				native: path.resolve(__dirname, "src/native/index.ts"),
			},
			// `.cjs`, because this package is `"type": "module"`: a `.js` file would be read as ES module syntax.
			fileName: (format, name) => (format === "es" ? `${name}.es.js` : `${name}.cjs`),
			formats: ["es", "cjs"],
		},
		rollupOptions: {
			// Externalize peer dependencies, the JSX runtime included (bundled, its CommonJS `require("react")` fails in a browser),
			// the optional Tamagui and React Native peers (their entries only), and the data package, which the consumer installs beside this one.
			external: [
				/^react(\/.*)?$/,
				/^react-dom(\/.*)?$/,
				/^@theholocron\/symbolset-icons(\/.*)?$/,
				/^tamagui(\/.*)?$/,
				/^@tamagui\//,
				/^react-native(\/.*)?$/,
				/^react-native-svg(\/.*)?$/,
			],
		},
	},
	plugins: [react()],
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
