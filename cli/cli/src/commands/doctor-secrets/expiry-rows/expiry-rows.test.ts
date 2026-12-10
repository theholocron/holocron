import { describe, expect, it } from "vitest";

import { expiryRows } from "./expiry-rows.js";

const rowsAt = (now: string) => expiryRows({ TOKEN: "2027-12-09" }, new Date(now));

describe("expiryRows", () => {
	it("has no row with nothing declared", () => {
		expect(expiryRows(undefined, new Date())).toEqual([]);
		expect(expiryRows({}, new Date())).toEqual([]);
	});

	it("passes while more than seven days are left", () => {
		expect(rowsAt("2027-12-01T00:00:00Z")).toEqual([
			{
				id: "expiry:TOKEN",
				title: "expiry TOKEN",
				status: "ok",
				detail: "expires in 8 days (declared: 2027-12-09)",
				problems: [],
			},
		]);
	});

	it.each([
		["2027-12-02T00:00:00Z", "expires in 7 days"],
		["2027-12-08T12:00:00Z", "expires in less than a day"],
		["2027-12-09T00:00:00Z", "expired"],
		["2028-01-01T00:00:00Z", "expired"],
	])("fails at %s", (now, text) => {
		const [row] = rowsAt(now);
		expect(row?.status).toBe("fail");
		expect(row?.problems).toEqual([`${text}: renew it, then change the date in \`repo.secrets.expires\``]);
	});
});
