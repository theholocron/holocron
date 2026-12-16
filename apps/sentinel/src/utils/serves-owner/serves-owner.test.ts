import { describe, expect, it } from "vitest";

import { deliveryOwners, parseAllowedOwners, servesOwner } from "./serves-owner.js";

const repo = (login: string) => ({ repository: { owner: { login } } });

describe("deliveryOwners", () => {
	it("reads the repository owner, the organization and the installation's account", () => {
		expect(deliveryOwners(repo("acme"))).toEqual(["acme"]);
		expect(deliveryOwners({ organization: { login: "acme" } })).toEqual(["acme"]);
		expect(deliveryOwners({ installation: { id: 1, account: { login: "acme" } } })).toEqual(["acme"]);
		expect(
			deliveryOwners({ ...repo("a"), organization: { login: "b" }, installation: { account: { login: "c" } } })
		).toEqual(["a", "b", "c"]);
	});

	it("leaves out the sender, repeats, blanks and shapes it cannot read", () => {
		expect(deliveryOwners({ sender: { login: "someone" } })).toEqual([]);
		expect(deliveryOwners({ ...repo("acme"), organization: { login: "acme" } })).toEqual(["acme"]);
		expect(
			deliveryOwners({ repository: { owner: { login: " " } }, organization: "acme", installation: 3 })
		).toEqual([]);
		expect(deliveryOwners({ repository: null, installation: null })).toEqual([]);
		expect(deliveryOwners(undefined)).toEqual([]);
	});
});

describe("parseAllowedOwners", () => {
	it("trims, lower-cases and drops empty entries; no login means no restriction", () => {
		expect([...(parseAllowedOwners(" TheHolocron , rando-id,, ") ?? [])]).toEqual(["theholocron", "rando-id"]);
		for (const setting of [undefined, "", "  ", " , "]) expect(parseAllowedOwners(setting)).toBeUndefined();
	});
});

describe("servesOwner", () => {
	it("serves every account when the setting is unset or blank", () => {
		for (const setting of [undefined, "", "   ", ","]) {
			expect(servesOwner(setting, repo("stranger"))).toEqual({ serves: true, owners: ["stranger"] });
			expect(servesOwner(setting, {}).serves).toBe(true);
		}
	});

	it("serves an allowed repository owner and refuses another", () => {
		expect(servesOwner("theholocron,rando-id", repo("rando-id"))).toEqual({ serves: true, owners: ["rando-id"] });
		expect(servesOwner("theholocron,rando-id", repo("stranger"))).toEqual({
			serves: false,
			owners: ["stranger"],
			owner: "stranger",
		});
	});

	it("takes the owner of an organization event from the organization", () => {
		expect(servesOwner("acme", { organization: { login: "acme" } }).serves).toBe(true);
		expect(servesOwner("acme", { organization: { login: "other" } })).toMatchObject({
			serves: false,
			owner: "other",
		});
	});

	it("takes the owner of an installation event from the installation's account", () => {
		expect(servesOwner("acme", { installation: { id: 1, account: { login: "acme" } } }).serves).toBe(true);
		expect(servesOwner("acme", { installation: { id: 1, account: { login: "stranger" } } })).toMatchObject({
			serves: false,
			owner: "stranger",
		});
	});

	it("matches logins case-insensitively and ignores spaces in the list", () => {
		expect(servesOwner("  TheHolocron ,Rando-ID ", repo("theholocron")).serves).toBe(true);
		expect(servesOwner("theholocron", repo("THEHOLOCRON")).serves).toBe(true);
		expect(servesOwner("theholocron", repo("theholocron-evil")).serves).toBe(false);
		expect(servesOwner("theholocron,rando-id", repo("theholocron,rando-id")).serves).toBe(false);
	});

	it("refuses when any account the payload names is not allowed", () => {
		expect(servesOwner("acme", { ...repo("acme"), organization: { login: "other" } })).toMatchObject({
			serves: false,
			owner: "other",
		});
	});

	it("refuses a payload that names no account once a list is set", () => {
		expect(servesOwner("acme", {})).toEqual({ serves: false, owners: [] });
		expect(servesOwner("acme", undefined).serves).toBe(false);
	});
});
