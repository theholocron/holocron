import { describe, expect, it, vi } from "vitest";

const createReadSeams = vi.hoisted(() => vi.fn());
const createWriteSeams = vi.hoisted(() => vi.fn());
vi.mock("../read-seams/create-read-seams/create-read-seams.js", () => ({ createReadSeams }));
vi.mock("../write-seams/write-seams.js", () => ({ createWriteSeams }));

import type { InstanceSeamContext } from "../new-instance.type.js";
import { createNewInstanceDeps } from "./create-new-instance-deps.js";

const context: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: () => {} };

describe("createNewInstanceDeps", () => {
	it("is the read seams and the write seams in one object, each built from the same context", () => {
		const load = vi.fn();
		const sync = vi.fn();
		createReadSeams.mockReturnValue({ load });
		createWriteSeams.mockReturnValue({ sync });
		const deps = createNewInstanceDeps(context);
		expect(deps).toEqual({ load, sync });
		expect(createReadSeams).toHaveBeenCalledWith(context);
		expect(createWriteSeams).toHaveBeenCalledWith(context);
	});
});
