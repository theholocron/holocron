import { describe, expect, it } from "vitest";

import { credentialsFailureNote } from "./credentials-failure-hints.js";

const failed = (message: string, key = "credentials", provider = "1password") => ({
	key,
	provider,
	error: { message },
});

describe("credentialsFailureNote", () => {
	it("is undefined when no credentials provider failed, whatever else did", () => {
		expect(credentialsFailureNote([])).toBeUndefined();
		expect(credentialsFailureNote([failed("boom", "coverage", "codecov")])).toBeUndefined();
	});

	it("names OP_ACCOUNT when more than one account is signed in", () => {
		const note = credentialsFailureNote([
			failed("1Password read failed: multiple accounts found, use --account or OP_ACCOUNT"),
		]);
		expect(note).toMatch(/^1password: more than one 1Password account/);
		expect(note).toMatch(/set OP_ACCOUNT/);
	});

	it("says op is not signed in", () => {
		const note = credentialsFailureNote([failed("1Password read failed: account is not signed in")]);
		expect(note).toMatch(/`op` is not signed in/);
		expect(note).toMatch(/op signin/);
	});

	it("says the app is locked", () => {
		expect(credentialsFailureNote([failed("the 1Password app is locked")])).toMatch(
			/locked or the unlock was refused/
		);
	});

	it("names the Environment that does not exist", () => {
		const note = credentialsFailureNote([
			failed('1password has no Environment named "theholocron/holocron - dev"'),
		]);
		expect(note).toMatch(/Environment "theholocron\/holocron - dev" does not exist/);
		expect(note).toMatch(/credentials\.environment/);
	});

	it("keeps the provider's own words for a cause it cannot tell apart, and says the keyring may have answered", () => {
		const note = credentialsFailureNote([failed("op exploded")]);
		expect(note).toMatch(/it could not be read \(op exploded\)/);
		expect(note).toMatch(/may have come from the keyring/);
	});

	it("says what a missing environment option needs", () => {
		const note = credentialsFailureNote([
			failed(
				"the 1password credentials provider has no `environment` option and `credentials.environment` is not set"
			),
		]);
		expect(note).toMatch(/set it so the vault can be read/);
	});

	it("joins several failed providers in the order they failed", () => {
		const note = credentialsFailureNote([
			failed("op exploded", "credentials", "1password"),
			failed("down", "credentials", "doppler"),
		]);
		expect(note).toMatch(/^1password: .*; doppler: /);
	});
});
