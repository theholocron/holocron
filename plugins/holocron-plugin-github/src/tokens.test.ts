import { forbiddenTokenLayers, tokenExpectations } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { EXPECTED } from "./probes/token/expectations.js";
import { PERMISSIONS } from "./probes/token/permissions.js";
import { TOKEN_RESOLVERS } from "./token-resolvers.js";
import { tokens } from "./tokens.js";

describe("the github tokens declaration", () => {
	it("declares every token's permissions from EXPECTED, by envName", () => {
		for (const token of tokens) expect(token.expect).toBe(EXPECTED[token.envName]);
		expect(Object.keys(EXPECTED).sort()).toEqual(tokens.map((t) => t.envName).sort());
	});

	it("names only permissions the probe knows how to read", () => {
		for (const e of tokenExpectations(tokens)) {
			for (const name of Object.keys(e.rules)) expect(Object.keys(PERMISSIONS)).toContain(name);
		}
	});

	it("marks as write only permissions the token requires somewhere, and the secrets token's org-secrets", () => {
		for (const token of tokens) {
			const required = new Set(tokenExpectations([token]).flatMap((e) => e.required));
			for (const name of token.expect?.writes ?? []) expect(required).toContain(name);
		}
		const [entry] = tokenExpectations(tokens, { envName: "HOLOCRON_SECRETS_TOKEN", layer: "ci" });
		expect(entry?.writes).toEqual(["org-secrets"]);
		expect(tokenExpectations(tokens, { envName: "HOLOCRON_READ_TOKEN", layer: "ci" })[0]?.writes).toEqual([]);
	});

	it("names the page that makes each token, for `holocron new instance`", () => {
		for (const token of tokens) expect(token.page).toBe("https://github.com/settings/personal-access-tokens/new");
	});

	it("has a resolver for each token, by its environment variable", () => {
		expect(Object.keys(TOKEN_RESOLVERS).sort()).toEqual(tokens.map((t) => t.envName).sort());
	});

	it("holds the release token in ci only, and every other token in local, dev and ci", () => {
		const layers = (envName: string) => tokenExpectations(tokens, { envName }).map((e) => e.layer);
		expect(layers("HOLOCRON_RELEASE_TOKEN")).toEqual(["ci"]);
		expect(layers("HOLOCRON_ADMIN_TOKEN")).toEqual(["local", "dev", "ci"]);
	});

	it("forbids the release token outside ci and the pull requests token outside agent, and no other token anywhere", () => {
		const forbidden = (envName: string) => forbiddenTokenLayers(tokens, { envName }).map((e) => e.layer);
		expect(forbidden("HOLOCRON_RELEASE_TOKEN")).toEqual(["local", "dev", "prod", "preview", "agent"]);
		expect(forbidden("HOLOCRON_PULLS_TOKEN")).toEqual(["local", "dev", "ci", "prod", "preview"]);
		// The other tokens are deliberately held in more than one layer, so none of them forbids a layer.
		const others = new Set(forbiddenTokenLayers(tokens).map((e) => e.envName));
		expect([...others].sort()).toEqual(["HOLOCRON_PULLS_TOKEN", "HOLOCRON_RELEASE_TOKEN"]);
	});

	it("gives the agent layer the read, issues and pull requests tokens only, with none of the broad ones", () => {
		const held = tokenExpectations(tokens, { layer: "agent" }).map((e) => e.envName);
		expect(held).toEqual(["HOLOCRON_READ_TOKEN", "HOLOCRON_ISSUES_TOKEN", "HOLOCRON_PULLS_TOKEN"]);
		const [pulls] = tokenExpectations(tokens, { envName: "HOLOCRON_PULLS_TOKEN", layer: "agent" });
		expect(pulls?.required).toEqual(["pull-requests", "contents"]);
		expect(pulls?.absent).toEqual(["administration", "secrets", "environments", "actions"]);
		for (const layer of ["local", "dev", "ci"] as const) {
			expect(tokenExpectations(tokens, { envName: "HOLOCRON_PULLS_TOKEN", layer })).toEqual([]);
		}
		const [read] = tokenExpectations(tokens, { envName: "HOLOCRON_READ_TOKEN", layer: "agent" });
		expect(read?.required).toEqual(["contents", "actions"]);
		expect(read?.absent).toEqual(["administration", "secrets", "environments"]);
		const [issues] = tokenExpectations(tokens, { envName: "HOLOCRON_ISSUES_TOKEN", layer: "agent" });
		expect(issues?.required).toEqual(["issues"]);
		for (const broad of [
			"HOLOCRON_ADMIN_TOKEN",
			"HOLOCRON_SECRETS_TOKEN",
			"HOLOCRON_DEPLOY_TOKEN",
			"HOLOCRON_ORG_TOKEN",
		]) {
			expect(tokenExpectations(tokens, { envName: broad, layer: "agent" })).toEqual([]);
		}
	});

	it("keeps the narrow tokens off administration and secrets, and org secrets off the admin token", () => {
		const absent = (envName: string) => tokenExpectations(tokens, { envName, layer: "ci" })[0]!.absent;
		expect(absent("HOLOCRON_READ_TOKEN")).toEqual(expect.arrayContaining(["administration", "secrets"]));
		expect(absent("HOLOCRON_ADMIN_TOKEN")).toEqual(["org-secrets", "webhooks"]);
		expect(absent("HOLOCRON_ORG_TOKEN")).toEqual(["org-secrets", "org-webhooks"]);
	});

	it("asks local and dev for the webhook permissions the relay source needs, and ci for none", () => {
		const required = (envName: string, layer: "local" | "dev" | "ci") =>
			tokenExpectations(tokens, { envName, layer })[0]!.required;
		for (const layer of ["local", "dev"] as const) {
			expect(required("HOLOCRON_ADMIN_TOKEN", layer)).toContain("webhooks");
			expect(required("HOLOCRON_ORG_TOKEN", layer)).toContain("org-webhooks");
		}
		expect(required("HOLOCRON_ADMIN_TOKEN", "ci")).not.toContain("webhooks");
		expect(required("HOLOCRON_ORG_TOKEN", "ci")).not.toContain("org-webhooks");
	});
});
