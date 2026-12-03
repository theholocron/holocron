import { describe, expect, it } from "vitest";

import type { Vault } from "../../../../plugin/index.js";
import { fakePorts } from "../instance-fixtures/instance.fixtures.js";
import type { InstanceSeamContext } from "../instance-seam-context/instance-seam-context.type.js";
import { createReadSeams } from "./create-read-seams.js";

const context: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: () => undefined };

const vault: Partial<Vault> = {
	providerName: "1password",
	readEnvironmentEntries: async () => [{ name: "HOLOCRON_AXIOM_ORG", value: "the-holocron", concealed: false }],
};

describe("createReadSeams", () => {
	it("says the config has not been loaded when the Environment or the read-backs are asked for first", async () => {
		const seams = createReadSeams(context, fakePorts());
		expect(await seams.readEnvironment("e")).toEqual({
			status: "unreadable",
			reason: "the instance's config has not been loaded yet",
		});
		const setup = await createReadSeams(context, fakePorts()).load("sentinel", "preview");
		const rows = await seams.readBack(setup);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "instance:read-back", status: "fail" });
	});

	it("loads the instance, then reads an Environment through the app's vault and runs the read-backs", async () => {
		const seams = createReadSeams(context, fakePorts({}, vault));
		const setup = await seams.load("sentinel", "preview");
		expect(setup.project).toBe("sentinel-preview");
		expect(await seams.readEnvironment("theholocron/holocron - prod", ["HOLOCRON_AXIOM_ORG"])).toEqual({
			status: "ok",
			entries: { HOLOCRON_AXIOM_ORG: { blank: false, concealed: false, value: "the-holocron" } },
		});
		const rows = await seams.readBack(setup);
		expect(rows.map((row) => row.id)).toEqual(["instance:webhook", "instance:github-app", "instance:secrets"]);
	});

	it("is unreadable, saying so, when the app's config names no vault", async () => {
		const seams = createReadSeams(context, fakePorts());
		await seams.load("sentinel", "preview");
		expect(await seams.readEnvironment("e")).toEqual({
			status: "unreadable",
			reason: "no vault provider is configured",
		});
	});

	it("lets a ConfigError from the load go to the orchestrator", async () => {
		const seams = createReadSeams(context, fakePorts());
		await expect(seams.load("nope", "preview")).rejects.toThrow(/no app named "nope"/);
	});
});
