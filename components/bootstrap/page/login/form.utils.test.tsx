import { describe, expect, it } from "vitest";

import { getCredentials } from "./form.utils";

const form = (entries: Record<string, string>) => {
	const data = new FormData();
	for (const [name, value] of Object.entries(entries)) data.set(name, value);
	return data;
};

describe("getCredentials", () => {
	it("uses the email address as the username", () => {
		expect(getCredentials(form({ email: "a@b.c", password: "p" }))).toEqual({ username: "a@b.c", password: "p" });
	});

	it("is null while a field is empty", () => {
		expect(getCredentials(form({ email: "a@b.c" }))).toBeNull();
	});
});
