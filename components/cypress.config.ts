import { defineConfig } from "cypress";
import vitePreprocessor from "cypress-vite";

/*
 * End-to-end specs, run against the dev apps the packages' `dev` scripts serve (CI's user-flow job does the same;
 * the paths are relative to this folder, so run it with `cypress run --project components`):
 * forms on 5174, interaction on 5175, page on 5176 and the bootstrap demo on 3000.
 *
 * @see https://docs.cypress.io/app/references/configuration
 */
export default defineConfig({
	e2e: {
		retries: { openMode: 0, runMode: 2 },
		specPattern: ["*/src/**/*.cy.ts", "bootstrap/page/**/*.cy.ts"],
		setupNodeEvents(on) {
			// The specs sit in five packages, each with its own tsconfig. Vite only strips the types, so none of those
			// configs decides how a spec compiles; each package type-checks its own specs.
			on("file:preprocessor", vitePreprocessor());
		},
		supportFile: false,
	},
	projectId: "1n67e4",
});
