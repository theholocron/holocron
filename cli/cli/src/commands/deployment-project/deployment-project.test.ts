import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { deploymentProject } from "./deployment-project.js";

type Raw = Parameters<typeof resolveConfig>[0];

const config = (providers: Record<string, unknown>) => resolveConfig({ name: "api", providers } as Raw);

describe("deploymentProject", () => {
	it("is the config's name when the deployment options set no project", () => {
		expect(deploymentProject(config({ deployment: ["vercel", { domain: "api.example.dev" }] }))).toBe("api");
	});

	it("is the project option when one is set", () => {
		expect(deploymentProject(config({ deployment: ["vercel", { project: "rando-api" }] }))).toBe("rando-api");
	});

	it("is the config's name with no deployment provider or a bare provider name", () => {
		expect(deploymentProject(config({}))).toBe("api");
		expect(deploymentProject(config({ deployment: "vercel" }))).toBe("api");
	});

	it("refuses an empty project, as deploy does", () => {
		expect(() => deploymentProject(config({ deployment: ["vercel", { project: "" }] }))).toThrow(/project/);
	});
});
