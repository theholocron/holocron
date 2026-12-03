import { tokenExpectations } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { tokens } from "./index.js";
import { EXPECTED } from "./probes/token/expectations.js";

describe("the plugin's tokens export", () => {
	it("lists each token the plugin resolves, with where it is looked up and what each layer's token must carry", () => {
		expect(tokens).toEqual([
			{
				envName: "HOLOCRON_AXIOM_TOKEN",
				vendorEnvName: "AXIOM_TOKEN",
				keyringKey: "axiom",
				// It checks the token against the dataset it is for, not the plugin's one `verifyToken`.
				verify: expect.any(Function),
				expect: EXPECTED,
			},
			{
				envName: "HOLOCRON_AXIOM_PERSONAL_TOKEN",
				keyringKey: "axiom.personal",
				optional: true,
				expect: { layers: ["local"] },
			},
		]);
	});

	it("declares the same rules in every layer, the agent one included: read and ingest required, query absent (the agent's token is its own value, with the same permissions)", () => {
		const permissions = tokens[0]!.expect!.permissions!;
		const rules = { read: "required", ingest: "required", query: "absent" };
		for (const layer of ["local", "dev", "ci", "prod", "agent"] as const) expect(permissions[layer]).toEqual(rules);
	});

	it("is read through tokenExpectations(), layer by layer", () => {
		expect(tokenExpectations(tokens, { envName: "HOLOCRON_AXIOM_TOKEN" }).map((e) => e.layer)).toEqual([
			"local",
			"dev",
			"ci",
			"prod",
			"agent",
		]);
		const [prod] = tokenExpectations(tokens, { layer: "prod", envName: "HOLOCRON_AXIOM_TOKEN" });
		expect(prod!.required).toEqual(["read", "ingest"]);
		expect(prod!.absent).toEqual(["query"]);
		expect(tokenExpectations(tokens, { layer: "test" })).toEqual([]);
	});
});
