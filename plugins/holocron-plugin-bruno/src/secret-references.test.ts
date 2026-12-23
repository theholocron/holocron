import { describe, expect, it } from "vitest";

import {
	commandLabel,
	healReferences,
	layeredName,
	normalizeSecretCommands,
	referencedName,
	referenceTo,
	type SecretWiring,
	sourceKey,
	withSecretReferences,
} from "./secret-references.js";

const WIRING: SecretWiring = { refs: { s: "S_ENTRY" }, layers: { E: "dev", Prod: "prod" } };

describe("layeredName", () => {
	it("puts the layer word in capitals before the entry", () => {
		expect(layeredName("dev", "SENTINEL_WEBHOOK_SECRET")).toBe("DEV_SENTINEL_WEBHOOK_SECRET");
		expect(layeredName("prod", "X")).toBe("PROD_X");
	});
});

describe("healReferences", () => {
	const text = "name: E\nvariables:\n  - name: a\n    value: x\n  - secret: true\n    name: s\n";

	it("makes the named secrets references to their layer's copy in a written file", () => {
		const healed = healReferences(text, WIRING);
		expect(healed).toContain('value: "{{process.env.DEV_S_ENTRY}}"');
		expect(healed).not.toContain("secret: true");
		expect(healed).toContain("value: x");
	});

	it("moves a reference that names another layer's copy", () => {
		const stale = 'name: Prod\nvariables:\n  - name: s\n    value: "{{process.env.S_ENTRY}}"\n';
		expect(healReferences(stale, WIRING)).toContain('value: "{{process.env.PROD_S_ENTRY}}"');
	});

	it("returns the file byte for byte when there is nothing to change", () => {
		expect(healReferences(text, undefined)).toBe(text);
		expect(healReferences(text, { refs: { other: "O" }, layers: { E: "dev" } })).toBe(text);
		// An environment with no layer keeps its secrets blank.
		expect(healReferences(text, { refs: { s: "S_ENTRY" }, layers: {} })).toBe(text);
		const healed = healReferences(text, WIRING);
		expect(healReferences(healed, WIRING)).toBe(healed);
	});

	it("leaves a plain variable that is not a reference alone, even when the wiring names it", () => {
		const plain = "name: E\nvariables:\n  - name: s\n    value: typed\n";
		expect(healReferences(plain, WIRING)).toBe(plain);
	});

	it("reads a file with no variables", () => {
		expect(healReferences("name: E\n", WIRING)).toBe("name: E\n");
	});
});

describe("referencedName", () => {
	it("reads the entry a value refers to, with or without spaces inside the braces", () => {
		expect(referencedName("{{process.env.A_SECRET}}")).toBe("A_SECRET");
		expect(referencedName(" {{ process.env._x1 }} ")).toBe("_x1");
	});

	it("is undefined for anything that is not exactly one reference", () => {
		for (const value of [
			"",
			"plain",
			"{{baseUrl}}",
			"a{{process.env.A}}",
			"{{process.env.A}}b",
			"{{process.env.1A}}",
		]) {
			expect(referencedName(value)).toBeUndefined();
		}
		expect(referencedName(undefined)).toBeUndefined();
	});

	it("round-trips with referenceTo", () => {
		expect(referencedName(referenceTo("NAME"))).toBe("NAME");
	});
});

describe("withSecretReferences", () => {
	const environment = {
		name: "E",
		variables: [
			{ name: "s", value: "", secret: true },
			{ name: "b", value: "", secret: true },
			{ name: "c", value: "x", secret: false },
		],
	};

	it("turns only the covered secrets into references to their layer's copy", () => {
		expect(withSecretReferences(environment, WIRING).variables).toEqual([
			{ name: "s", value: "{{process.env.DEV_S_ENTRY}}", secret: false },
			{ name: "b", value: "", secret: true },
			{ name: "c", value: "x", secret: false },
		]);
	});

	it("leaves an environment with no layer, or an unnamed one, with blank secrets", () => {
		expect(withSecretReferences(environment, { refs: WIRING.refs, layers: { Other: "dev" } }).variables).toEqual(
			environment.variables
		);
		const unnamed = { variables: environment.variables };
		expect(withSecretReferences(unnamed, WIRING).variables).toEqual(environment.variables);
	});

	it("returns the environment as it is with no wiring, or no variables", () => {
		expect(withSecretReferences(environment, undefined)).toBe(environment);
		const bare: { variables?: unknown[] } = {};
		expect(withSecretReferences(bare, WIRING)).toBe(bare);
	});
});

describe("commands as a source of a secret variable (#3426)", () => {
	const wiring: SecretWiring = {
		refs: { s: "S_ENTRY" },
		commands: { authToken: { run: ["rando", "create", "token"], env: ["CLERK_SECRET_KEY"] } },
		layers: { Preview: "preview" },
	};

	it("labels a command's value from its variable's name", () => {
		expect(commandLabel("authToken")).toBe("AUTH_TOKEN");
		expect(commandLabel("auth-token")).toBe("AUTH_TOKEN");
		expect(commandLabel("token2Go")).toBe("TOKEN2_GO");
		expect(commandLabel("__x__")).toBe("X");
	});

	it("builds a reference from the entry for a variable in refs, the label for one in commands, else none", () => {
		expect(sourceKey(wiring, "s")).toBe("S_ENTRY");
		expect(sourceKey(wiring, "authToken")).toBe("AUTH_TOKEN");
		expect(sourceKey(wiring, "other")).toBeUndefined();
		expect(sourceKey({ refs: {}, layers: {} }, "authToken")).toBeUndefined();
	});

	it("writes a command's variable as a reference to its layer's copy, like an entry's", () => {
		const out = withSecretReferences(
			{
				name: "Preview",
				variables: [
					{ name: "authToken", secret: true, value: "" },
					{ name: "other", secret: true, value: "" },
				],
			},
			wiring
		);
		expect(out.variables).toEqual([
			{ name: "authToken", secret: false, value: "{{process.env.PREVIEW_AUTH_TOKEN}}" },
			{ name: "other", secret: true, value: "" },
		]);
	});

	it("takes a command as a list or as an object with the entries it needs", () => {
		expect(
			normalizeSecretCommands({ a: ["x", "y"], b: { command: ["z"], env: ["E"] }, c: { command: ["w"] } }, {})
		).toEqual({ a: { run: ["x", "y"], env: [] }, b: { run: ["z"], env: ["E"] }, c: { run: ["w"], env: [] } });
	});

	it.each([
		["a string", { a: "rando create token" }],
		["an empty list", { a: [] }],
		["a list with a non-string", { a: ["x", 1] }],
		["an empty program", { a: [""] }],
		["an object with no command", { a: { env: ["E"] } }],
		["an env that is not a list", { a: { command: ["x"], env: "E" } }],
		["null", { a: null }],
	])("refuses %s, naming the variable", (_why, raw) => {
		expect(() => normalizeSecretCommands(raw as Record<string, unknown>, {})).toThrow(/secretCommands\.a/);
	});

	it("refuses a variable that secretRefs also gives an entry", () => {
		expect(() => normalizeSecretCommands({ s: ["x"] }, { s: "S_ENTRY" })).toThrow(/secretRefs already gives s/);
	});
});
