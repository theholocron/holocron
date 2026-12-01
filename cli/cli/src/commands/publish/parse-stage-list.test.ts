import { describe, expect, it } from "vitest";

import { parseStageList } from "./parse-stage-list.js";

const SAMPLE = `id: 790be6b3-a8cf-4a72-b0e3-556c69ae7e56
package name: @theholocron/stage-test
version: 0.0.1
status: validating
tag: latest
date staged: 2026-12-01T04:20:01.075Z
staged by: thenewton (user)
shasum: 4fdc338383e19f407bddc82738d72a3bda68dbfb
access: public
`;

describe("parseStageList", () => {
	it("reads the stage `npm stage list` printed", () => {
		expect(parseStageList(SAMPLE)).toEqual([
			{
				id: "790be6b3-a8cf-4a72-b0e3-556c69ae7e56",
				name: "@theholocron/stage-test",
				version: "0.0.1",
				status: "validating",
			},
		]);
	});

	it("reads several stages, one block each", () => {
		const second = SAMPLE.replace("790be6b3", "11111111")
			.replace("stage-test", "other")
			.replace("validating", "ready");
		const stages = parseStageList(`${SAMPLE}\n${second}`);
		expect(stages.map((s) => s.name)).toEqual(["@theholocron/stage-test", "@theholocron/other"]);
		expect(stages[1]?.status).toBe("ready");
	});

	it("drops a block with no name or version, and unfamiliar output reads as none", () => {
		expect(parseStageList("id: abc\nstatus: validating\n")).toEqual([]);
		expect(parseStageList("nothing is staged")).toEqual([]);
		expect(parseStageList("")).toEqual([]);
	});

	it("keeps a block that has no status line, with an empty status", () => {
		expect(parseStageList("id: abc\npackage name: @a/b\nversion: 1.0.0\n")).toEqual([
			{ id: "abc", name: "@a/b", version: "1.0.0", status: "" },
		]);
	});
});
