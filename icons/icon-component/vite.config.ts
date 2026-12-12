import { existsSync, readdirSync, readFileSync } from "node:fs";
import * as path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const GENERATED = path.resolve(__dirname, "src/generated");

/**
 * One entry per generated set (`src/generated/<set>/index.ts`), so a consumer who imports `standard` never loads the
 * fourteen others. With nothing generated (a clone with no access to the licensed fonts) only the root entry is built.
 */
function setEntries(): Record<string, string> {
	if (!existsSync(GENERATED)) {
		return {};
	}

	return Object.fromEntries(
		readdirSync(GENERATED, { withFileTypes: true })
			.filter((entry) => entry.isDirectory() && existsSync(path.join(GENERATED, entry.name, "index.ts")))
			.map((entry) => [entry.name, path.join(GENERATED, entry.name, "index.ts")])
	);
}

/** Copies each generated set's standalone sprite to `dist/sprites/<set>.svg`, for a consumer who serves it as a cached file. */
function emitSprites(entries: string[]): Plugin {
	return {
		generateBundle() {
			for (const set of entries) {
				this.emitFile({
					fileName: `sprites/${set}.svg`,
					source: readFileSync(path.join(GENERATED, set, `${set}.svg`)),
					type: "asset",
				});
			}
		},
		name: "emit-sprites",
	};
}

const sets = setEntries();

/*
 * @see https://vitejs.dev/config/
 */
export default defineConfig({
	build: {
		lib: {
			entry: { index: path.resolve(__dirname, "src/index.ts"), ...sets },
			// `.cjs`, because this package is `"type": "module"`: a `.js` file would be read as ES module syntax.
			fileName: (format, name) => (format === "es" ? `${name}.es.js` : `${name}.cjs`),
			formats: ["es", "cjs"],
		},
		rollupOptions: {
			// Externalize peer dependencies, the JSX runtime included (bundled, its CommonJS `require("react")` fails in a browser)
			external: [/^react(\/.*)?$/, /^react-dom(\/.*)?$/],
		},
	},
	plugins: [react(), emitSprites(Object.keys(sets))],
	publicDir: false,
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
