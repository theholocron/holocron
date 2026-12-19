import type { ReleaseTagCheck } from "@theholocron/astromech";
import { describe, expect, it } from "vitest";

import { lineState } from "./line-state.js";
import type { LineStateInput } from "./line-state.type.js";

const check = (state: ReleaseTagCheck["state"]): ReleaseTagCheck => ({
	line: "clients",
	distTag: "latest",
	tag: "clients-v1.0.0",
	version: "1.0.0",
	state,
	behind: [],
});
const tag = (createdAt?: number) => ({
	name: "clients-v1.0.0",
	version: "1.0.0",
	...(createdAt === undefined ? {} : { createdAt }),
});
const run = (startedAt: number, sawAll = true) => ({ startedAt, sawAll: () => sawAll });

const state = (input: Partial<LineStateInput>) => lineState({ counting: 0, job: "none", ...input });

describe("lineState", () => {
	it("is pending while the line's job is active, and failed once it failed, whatever else is true", () => {
		expect(state({ job: "active", npm: check("wedged"), counting: 3 })).toBe("pending");
		expect(state({ job: "failed", npm: check("published") })).toBe("failed");
	});

	it("is failed for a newest tag npm never received, and pending for one it may still be receiving", () => {
		expect(state({ npm: check("wedged") })).toBe("failed");
		expect(state({ npm: check("pending"), counting: 2 })).toBe("pending");
	});

	it("is released when the latest run cut the newest tag, with nothing left to release", () => {
		expect(state({ lastTag: tag(1_000), run: run(900), npm: check("published"), job: "success" })).toBe("released");
		expect(state({ lastTag: tag(900), run: run(900) })).toBe("released");
	});

	it("is nothing when the newest tag is older than the latest run, or no run or tag time is known", () => {
		expect(state({ lastTag: tag(800), run: run(900), job: "success" })).toBe("nothing");
		expect(state({ lastTag: tag(), run: run(900) })).toBe("nothing");
		expect(state({ lastTag: tag(1_000) })).toBe("nothing");
		expect(state({})).toBe("nothing");
	});

	it("is not started when commits count and no job has run", () => {
		expect(state({ counting: 2, lastTag: tag(1_000), run: run(900, false), job: "none" })).toBe("not started");
		expect(state({ counting: 2 })).toBe("not started");
	});

	it("is skipped when the run saw every counting commit and finished green without a release", () => {
		expect(state({ counting: 2, run: run(900, true), job: "success" })).toBe("skipped");
	});

	it("is not started when the run finished green but missed a commit that came after it", () => {
		expect(state({ counting: 2, run: run(900, false), job: "success" })).toBe("not started");
		expect(state({ counting: 2, job: "success" })).toBe("not started");
	});
});
