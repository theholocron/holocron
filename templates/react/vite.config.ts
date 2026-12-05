import { reactLibrary } from "@theholocron/vite-config/react-library";

/*
 * `exports` and `style` in package.json name the files this build writes: the CommonJS entry is `.cjs` (this package
 * is `"type": "module"`, so a `.js` file would be read as ESM), the stylesheet is `style.css`, and `public/` (the mock
 * worker) is left out of `dist/`. The declarations come from `tsconfig.build.json`.
 *
 * @see https://vitejs.dev/config/
 */
export default reactLibrary({
	name: "react-template",
	overrides: {
		publicDir: false,
		build: {
			lib: {
				entry: "src/index.ts",
				fileName: (format: string) => (format === "cjs" ? "react-template.cjs" : `react-template.${format}.js`),
				cssFileName: "style",
			},
		},
	},
});
