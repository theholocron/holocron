import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const NAME = "interaction-component";
/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: path.resolve(import.meta.dirname, "src/index.ts"), // Entry point of your library
			name: NAME,
			formats: ["es", "cjs"], // Specify formats (ESM and CommonJS)
			// The package is `"type": "module"`, so the CommonJS build must not end in `.js`.
			fileName: (format) => (format === "es" ? `${NAME}.es.js` : `${NAME}.cjs`),
		},
		rollupOptions: {
			// Externalize the peer dependencies and everything they ship under a subpath (`react/jsx-runtime`).
			external: [
				/^react(\/.*)?$/,
				/^react-dom(\/.*)?$/,
				/^tamagui(\/.*)?$/,
				/^@theholocron\/sounds-component(\/.*)?$/,
				/^@tamagui\//,
				/^@tabler\/icons-react(\/.*)?$/,
			],
			output: {
				globals: {
					react: "React",
					"react-dom": "ReactDOM",
				},
			},
		},
	},
	// A fixed port: the Cypress specs in the root `cypress/` folder visit this dev server.
	server: { port: 5175, strictPort: true },
	plugins: [
		react(),
		// The declaration files `types` in package.json points at; the stories and tests are not part of the package.
		dts({
			include: ["src"],
			exclude: ["src/**/*.story.tsx", "src/**/*.test.tsx", "src/**/*.cy.ts"],
			tsconfigPath: "./tsconfig.json",
		}),
	],
	// Tamagui reads `process.env`, which a browser does not have (the library build leaves `tamagui` external).
	define: tamaguiDefine,
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"), // Example alias, adjust as needed
		},
	},
});
