import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const NAME = "page-component";

/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			// One file per public entry: `.` and `./listing` (see `exports` in package.json).
			entry: {
				[NAME]: path.resolve(__dirname, "src/index.ts"),
				"listing/index": path.resolve(__dirname, "src/listing/index.ts"),
			},
			formats: ["es", "cjs"],
			fileName: (format, entryName) => `${entryName}.${format}.js`,
		},
		rollupOptions: {
			// Everything the package depends on or peers on stays out of the bundle, the JSX runtime included.
			external: [
				/^react(\/|$)/,
				/^react-dom(\/|$)/,
				/^tamagui(\/.*)?$/,
				/^@tamagui\//,
				/^@tabler\//,
				/^@theholocron\//,
			],
		},
	},
	// A fixed port: the Cypress specs in the root `cypress/` folder visit this dev server.
	server: { port: 5176, strictPort: true },
	plugins: [
		react(),
		dts({
			entryRoot: "src",
			include: ["src"],
			exclude: ["src/**/*.story.tsx", "src/**/*.test.tsx", "src/**/*.cy.ts"],
		}),
	],
	// Tamagui (the interaction components) reads `process.env`, which a browser does not have.
	define: tamaguiDefine,
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
