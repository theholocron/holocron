import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

import { spawnSync } from "node:child_process";

import { defaultApproveExec } from "./default-approve-exec.js";

const spy = spawnSync as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
	spy.mockReset();
	spy.mockReturnValue({ status: 0, stdout: "out", stderr: "err" });
});

describe("defaultApproveExec", () => {
	it("drops the npm token variables and the OTP variable, keeps the rest, and pipes output", async () => {
		vi.stubEnv("HOLOCRON_NPM_TOKEN", "t1");
		vi.stubEnv("NPM_TOKEN", "t2");
		vi.stubEnv("HOLOCRON_OTP", "123456");
		vi.stubEnv("npm_config_//registry.npmjs.org/:_authToken", "t3");
		vi.stubEnv("HOLOCRON_KEEP_ME", "yes");
		try {
			const result = await defaultApproveExec("npm", ["stage", "list"], { cwd: "/repo" });
			expect(result).toEqual({ exitCode: 0, stdout: "out", stderr: "err" });
			const options = spy.mock.calls[0]![2] as { env: Record<string, string>; stdio: unknown };
			expect(options.stdio).toEqual(["inherit", "pipe", "pipe"]);
			expect(Object.keys(options.env)).not.toContain("HOLOCRON_NPM_TOKEN");
			expect(Object.keys(options.env)).not.toContain("NPM_TOKEN");
			expect(Object.keys(options.env)).not.toContain("HOLOCRON_OTP");
			expect(Object.keys(options.env).some((k) => k.endsWith(":_authToken"))).toBe(false);
			expect(options.env.HOLOCRON_KEEP_ME).toBe("yes");
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it("inherits all three streams when asked, and reports a missing status as -1", async () => {
		spy.mockReturnValue({ status: null });
		const result = await defaultApproveExec("npm", ["stage", "approve", "1"], { cwd: "/repo", inherit: true });
		expect(result).toEqual({ exitCode: -1, stdout: "", stderr: "" });
		expect((spy.mock.calls[0]![2] as { stdio: unknown }).stdio).toBe("inherit");
	});
});
