import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import react from "@vitejs/plugin-react";
import * as fs from "fs";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const NAME = "form-component";

// Helper function to dynamically get all entry points
function getEntries(baseDir: string) {
	const entries: Record<string, string> = {};
	const subdirs = fs.readdirSync(baseDir, { withFileTypes: true });

	subdirs.forEach((dir) => {
		if (dir.isDirectory()) {
			const entryPath = path.join(baseDir, dir.name, "index.ts");
			if (fs.existsSync(entryPath)) {
				entries[dir.name] = entryPath; // Use folder name as key
			}
		}
	});

	return entries;
}

const entries = {
	index: path.resolve(import.meta.dirname, "src/index.ts"), // Main entry point
	...getEntries(path.resolve(import.meta.dirname, "src")), // Dynamically detect submodule entries
};

export default defineConfig({
	build: {
		lib: {
			entry: entries,
			name: NAME,
			formats: ["es", "cjs"], // Output ES and CJS formats
			// The package is `"type": "module"`, so the CommonJS files need the `.cjs` extension to load as CommonJS.
			fileName: (format, entryName) =>
				`${entryName === "index" ? NAME : `${entryName}/index`}.${format === "es" ? "js" : "cjs"}`,
		},
		rollupOptions: {
			// Every peer dependency, and its subpaths such as `react/jsx-runtime`, stays out of the bundle.
			external: [/^react(-dom)?(\/.*)?$/, /^tamagui(\/.*)?$/, /^@tamagui\//, /^@tabler\//],
			output: {
				globals: {
					react: "React",
					"react-dom": "ReactDOM",
				},
			},
		},
	},
	// A fixed port: the Cypress specs in the root `cypress/` folder visit this dev server.
	server: { port: 5174, strictPort: true },
	plugins: [
		react(),
		dts({
			// One declaration file per source file, so each `exports` subpath has its own `index.d.ts`.
			entryRoot: "src",
			exclude: ["src/**/*.story.tsx", "src/**/*.mock.ts", "src/**/*.test.{ts,tsx}", "src/**/*.cy.ts"],
			include: ["src/**/*.ts", "src/**/*.tsx"],
			outDirs: "dist",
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
