import { spawnSync } from "node:child_process";

import { describe, expect, it, vi } from "vitest";

import { defaultGh } from "./default-gh.js";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

describe("defaultGh", () => {
	it("runs gh with the arguments and returns its status and output", () => {
		vi.mocked(spawnSync).mockReturnValueOnce({ status: 0, stdout: "true\n" } as never);
		expect(defaultGh(["repo", "view"])).toEqual({ status: 0, stdout: "true\n" });
		expect(spawnSync).toHaveBeenCalledWith("gh", ["repo", "view"], { encoding: "utf8" });
	});

	it("gives an empty output when there is none, and the start error when gh did not start", () => {
		const error = new Error("ENOENT");
		vi.mocked(spawnSync).mockReturnValueOnce({ status: null, error } as never);
		expect(defaultGh(["--version"])).toEqual({ status: null, stdout: "", error });
	});
});
