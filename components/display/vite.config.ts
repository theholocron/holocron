import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const NAME = "display-component";
/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: path.resolve(__dirname, "src/index.ts"), // Entry point of your library
			name: NAME,
			formats: ["es", "cjs"], // Specify formats (ESM and CommonJS)
			fileName: (format) => `${NAME}.${format}.js`,
		},
		rollupOptions: {
			// Externalize peer dependencies, the JSX runtime included (bundled, its CommonJS `require("react")` fails in a browser)
			external: [
				/^react(\/.*)?$/,
				/^react-dom(\/.*)?$/,
				/^tamagui(\/.*)?$/,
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
	server: { port: 5173, strictPort: true },
	plugins: [react()],
	// Tamagui reads `process.env`, which a browser does not have (the library build leaves `tamagui` external).
	define: tamaguiDefine,
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"), // Example alias, adjust as needed
		},
	},
});
