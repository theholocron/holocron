import { describe, expect, it } from "vitest";

import { parseStageId } from "./parse-stage-id.js";

describe("parseStageId", () => {
	it("reads the id npm prints", () => {
		expect(
			parseStageId("+ @theholocron/stage-test@0.0.1 (staged with id 790be6b3-a8cf-4a72-b0e3-556c69ae7e56)\n")
		).toBe("790be6b3-a8cf-4a72-b0e3-556c69ae7e56");
	});
	it("is undefined when there is none", () => {
		expect(parseStageId("nothing here")).toBeUndefined();
	});
});
