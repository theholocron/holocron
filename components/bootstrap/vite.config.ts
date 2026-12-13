import * as path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const MODULES = ["bootstrap", "configuration", "environment", "fullstory", "konami", "loading", "location", "storage"];

// One entry per subpath of the package (see `exports`), so each module can be imported on its own.
const ENTRIES: Record<string, string> = {
	bootstrap: "src/index.ts",
	...Object.fromEntries(MODULES.map((name) => [`${name}/index`, `src/${name}/index.ts`])),
};

/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: Object.fromEntries(
				Object.entries(ENTRIES).map(([name, file]) => [name, path.resolve(__dirname, file)])
			),
			formats: ["es", "cjs"], // Specify formats (ESM and CommonJS)
			fileName: (format, entryName) => `${entryName}.${format}.js`,
		},
		rollupOptions: {
			external: ["react", "react-dom", "react/jsx-runtime", /^@theholocron\//, /^@fullstory\/browser(\/.*)?$/], // Externalize peer dependencies and dependencies
			output: {
				globals: {
					react: "React",
					"react-dom": "ReactDOM",
				},
			},
		},
	},
	plugins: [react()],
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"), // Example alias, adjust as needed
		},
	},
});
