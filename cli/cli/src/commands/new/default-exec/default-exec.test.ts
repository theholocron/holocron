import { execFileSync } from "node:child_process";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultExec } from "./default-exec.js";

vi.mock("node:child_process", () => ({ execFileSync: vi.fn() }));

describe("defaultExec", () => {
	beforeEach(() => {
		vi.stubEnv("GITHUB_TOKEN", "secret");
		vi.stubEnv("HOLOCRON_ADMIN_TOKEN", "secret");
		vi.stubEnv("MARKER", "kept");
	});
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.mocked(execFileSync).mockReset();
	});

	const lastEnv = () => vi.mocked(execFileSync).mock.calls[0]?.[2]?.env as NodeJS.ProcessEnv | undefined;

	it("runs the command in the directory, with this process's environment untouched", () => {
		defaultExec("pnpm", ["install"], { cwd: "/repo", stdio: "inherit" });
		expect(execFileSync).toHaveBeenCalledWith("pnpm", ["install"], { cwd: "/repo", stdio: "inherit" });
	});

	it("adds the given variables to the environment", () => {
		defaultExec("holocron", ["setup"], { cwd: "/repo", stdio: "inherit", env: { EXTRA: "1" } });
		expect(lastEnv()).toMatchObject({ EXTRA: "1", GITHUB_TOKEN: "secret", MARKER: "kept" });
	});

	it("with cleanEnv, removes the credential variables and keeps the rest", () => {
		defaultExec("pnpm", ["install"], { cwd: "/repo", stdio: "inherit", cleanEnv: true });
		const env = lastEnv()!;
		expect(env).not.toHaveProperty("GITHUB_TOKEN");
		expect(env).not.toHaveProperty("HOLOCRON_ADMIN_TOKEN");
		expect(env["MARKER"]).toBe("kept");
	});

	it("with cleanEnv, still adds the given variables", () => {
		defaultExec("pnpm", ["install"], { cwd: "/repo", stdio: "inherit", cleanEnv: true, env: { EXTRA: "1" } });
		expect(lastEnv()).toMatchObject({ EXTRA: "1", MARKER: "kept" });
		expect(lastEnv()).not.toHaveProperty("GITHUB_TOKEN");
	});
});
