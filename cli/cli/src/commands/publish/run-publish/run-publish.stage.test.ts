import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { makeTempWorkspace, TEST_ORG, TEST_PACKAGES, TEST_REPO } from "../publish.fixtures.js";
import type { PublishExecResult } from "../publish.type.js";
import { NPM_AUTH_ENV_KEY } from "../stage-packages/index.js";
import { runPublish } from "./run-publish.js";

const TOKEN = "npm_SECRETTOKENVALUE123";
const ID_FOO = "790be6b3-a8cf-4a72-b0e3-556c69ae7e56";
const ID_BAR = "11111111-a8cf-4a72-b0e3-556c69ae7e56";

type Call = { cmd: string; args: string[]; env?: Record<string, string> };

function stageExec(
	opts: {
		npmVersion?: string;
		nodeVersion?: string;
		whoami?: PublishExecResult;
		pendingList?: string;
		failStageAt?: number;
	} = {}
) {
	const calls: Call[] = [];
	let staged = 0;
	const exec = async (
		cmd: string,
		args: string[],
		o: { cwd: string; env?: Record<string, string> }
	): Promise<PublishExecResult> => {
		calls.push({ cmd, args: [...args], env: o.env });
		if (cmd === "npm" && args[0] === "--version") {
			return { exitCode: 0, stdout: `${opts.npmVersion ?? "11.15.0"}\n`, stderr: "" };
		}
		if (cmd === "node" && args[0] === "--version") {
			return { exitCode: 0, stdout: `${opts.nodeVersion ?? "v24.0.0"}\n`, stderr: "" };
		}
		if (cmd === "npm" && args[0] === "stage" && args[1] === "list") {
			return { exitCode: 0, stdout: opts.pendingList ?? "", stderr: "" };
		}
		if (cmd === "npm" && args[0] === "whoami") {
			return opts.whoami ?? { exitCode: 0, stdout: "iamnewton\n", stderr: "" };
		}
		if (cmd === "pnpm" && args.includes("publish")) return { exitCode: 0, stdout: "", stderr: "" };
		if (cmd === "pnpm" && args[0] === "pack") {
			return { exitCode: 0, stdout: "pkg-1.0.0.tgz\n", stderr: "" };
		}
		if (cmd === "npm" && args[0] === "stage") {
			if (staged === opts.failStageAt) return { exitCode: 1, stdout: "", stderr: "registry said no" };
			const id = staged === 0 ? ID_FOO : ID_BAR;
			staged += 1;
			return { exitCode: 0, stdout: `+ pkg@1.0.0 (staged with id ${id})\n`, stderr: "" };
		}
		// `npm view` (does the package exist?): not found
		return { exitCode: 1, stdout: "", stderr: "E404" };
	};
	return { exec, calls };
}

const base = (env: NodeJS.ProcessEnv, extra: Record<string, unknown> = {}) => ({
	cwd: "/tmp/test",
	env,
	packages: TEST_PACKAGES,
	repoName: TEST_REPO,
	orgName: TEST_ORG,
	...extra,
});

describe("runPublish with a stage-only npm token", () => {
	it("stages each package, prints approve lines, never logs in and never prints the token", async () => {
		const { exec, calls } = stageExec();
		const lines: string[] = [];
		const login = async () => ({ exitCode: 0 });
		let loginCalled = false;
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
			login: async () => {
				loginCalled = true;
				return login();
			},
		});
		expect(report.status).toBe("ok");
		expect(report.staged?.map((s) => s.id)).toEqual([ID_FOO, ID_BAR]);
		expect(loginCalled).toBe(false);
		expect(calls.some((c) => c.cmd === "pnpm" && c.args[0] === "publish")).toBe(false);
		const stages = calls.filter((c) => c.cmd === "npm" && c.args[0] === "stage" && c.args[1] === "publish");
		expect(stages).toHaveLength(2);
		expect(stages[0]?.env).toEqual({ [NPM_AUTH_ENV_KEY]: TOKEN });
		const out = lines.join("\n");
		expect(out).toContain(`npm stage approve ${ID_FOO}`);
		expect(out).toContain(`npm stage approve ${ID_BAR}`);
		expect(out).toMatch(/Staged Packages/);
		expect(out).toMatch(/2FA/);
		expect(out).toMatch(/short-lived/);
		expect(out).not.toContain(TOKEN);
		expect(JSON.stringify(calls.map((c) => c.args))).not.toContain(TOKEN);
	});

	it("reads the bare NPM_TOKEN as a fallback", async () => {
		const { exec, calls } = stageExec();
		await runPublish({ ...base({ NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(calls.some((c) => c.cmd === "npm" && c.args[0] === "stage")).toBe(true);
	});

	it("writes no .npmrc", async () => {
		const root = makeTempWorkspace({ "package.json": { name: "x" } });
		const { exec } = stageExec();
		await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }, { cwd: root }), print: () => {}, exec });
		expect(existsSync(join(root, ".npmrc"))).toBe(false);
	});

	it("stops with the needed version when npm is older than 11.15", async () => {
		const { exec, calls } = stageExec({ npmVersion: "11.14.0" });
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(report.status).toBe("fail");
		expect(report.message).toContain("11.15.0");
		expect(calls.some((c) => c.args[0] === "stage" || c.args[0] === "whoami")).toBe(false);
	});

	it("names an expired token (E401) and does not log in", async () => {
		const { exec } = stageExec({
			whoami: { exitCode: 1, stdout: "", stderr: `npm error code E401 token ${TOKEN}` },
		});
		let loginCalled = false;
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
			login: async () => {
				loginCalled = true;
				return { exitCode: 0 };
			},
		});
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/E401/);
		expect(report.message).toMatch(/HOLOCRON_NPM_TOKEN/);
		expect(loginCalled).toBe(false);
		expect(lines.join("\n")).not.toContain(TOKEN);
	});

	it("redacts the token from a stage failure", async () => {
		const exec = async (cmd: string, args: string[]): Promise<PublishExecResult> => {
			if (cmd === "npm" && args[0] === "--version") return { exitCode: 0, stdout: "11.15.0", stderr: "" };
			if (cmd === "node") return { exitCode: 0, stdout: "v24.0.0", stderr: "" };
			if (cmd === "npm" && args[0] === "stage" && args[1] === "list")
				return { exitCode: 0, stdout: "", stderr: "" };
			if (cmd === "npm" && args[0] === "whoami") return { exitCode: 0, stdout: "me", stderr: "" };
			if (cmd === "pnpm") return { exitCode: 0, stdout: "a.tgz", stderr: "" };
			if (args[0] === "stage") return { exitCode: 1, stdout: "", stderr: `denied for ${TOKEN}` };
			return { exitCode: 1, stdout: "", stderr: "E404" };
		};
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(report.status).toBe("fail");
		expect(report.message).toContain("***");
		expect(`${report.message}${lines.join("\n")}`).not.toContain(TOKEN);
	});

	it("dry-run stages nothing and does not print the token", async () => {
		const { exec, calls } = stageExec();
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }, { dryRun: true }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(report.status).toBe("dry-run");
		expect(calls.some((c) => c.args[0] === "stage" || c.args[0] === "pack")).toBe(false);
		const out = lines.join("\n");
		expect(out).toContain("would stage");
		expect(out).not.toContain(TOKEN);
	});

	it("stops when npm --version itself fails, saying none was found", async () => {
		const exec = async (cmd: string, args: string[]): Promise<PublishExecResult> =>
			cmd === "npm" && args[0] === "--version"
				? { exitCode: 1, stdout: "", stderr: "" }
				: { exitCode: 1, stdout: "", stderr: "E404" };
		const report = await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(report.status).toBe("fail");
		expect(report.message).toContain("found none");
	});

	it("stops with the needed Node version when Node is older than 22.14", async () => {
		const { exec, calls } = stageExec({ nodeVersion: "v22.13.1" });
		const report = await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(report.status).toBe("fail");
		expect(report.message).toContain("Node 22.14.0");
		expect(report.message).toContain("v22.13.1");
		expect(calls.some((c) => c.args[0] === "stage" || c.args[0] === "whoami")).toBe(false);
	});

	it("stops when node --version itself fails, saying none was found", async () => {
		const exec = async (cmd: string, args: string[]): Promise<PublishExecResult> => {
			if (cmd === "npm" && args[0] === "--version") return { exitCode: 0, stdout: "11.15.0", stderr: "" };
			return { exitCode: 1, stdout: "", stderr: "" };
		};
		const report = await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(report.message).toContain("Node 22.14.0");
		expect(report.message).toContain("found none");
	});

	it("reports what was staged before a later package fails, with its approve line", async () => {
		const { exec } = stageExec({ failStageAt: 1 });
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(report.status).toBe("fail");
		expect(report.staged?.map((s) => s.id)).toEqual([ID_FOO]);
		const out = lines.join("\n");
		expect(out).toContain("staged before the failure");
		expect(out).toContain(`npm stage approve ${ID_FOO}`);
		expect(out).not.toContain(ID_BAR);
	});

	it("does not stage a package twice when a rerun finds it pending, and reports its id again", async () => {
		const pendingList = `id: ${ID_BAR}\npackage name: @theholocron/foo\nversion: 1.0.0\nstatus: validating\n`;
		const { exec, calls } = stageExec({ pendingList });
		const lines: string[] = [];
		const report = await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(report.status).toBe("ok");
		expect(report.staged?.find((s) => s.name === "@theholocron/foo")).toMatchObject({ id: ID_BAR, resumed: true });
		expect(calls.filter((c) => c.args[0] === "stage" && c.args[1] === "publish")).toHaveLength(1);
		expect(lines.join("\n")).toContain("already staged");
	});

	it("reports any other whoami failure with what npm said", async () => {
		const { exec } = stageExec({ whoami: { exitCode: 1, stdout: "", stderr: `ENOTFOUND registry for ${TOKEN}` } });
		const report = await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(report.status).toBe("fail");
		expect(report.message).toContain("npm whoami failed with HOLOCRON_NPM_TOKEN: ENOTFOUND");
		expect(report.message).not.toContain(TOKEN);
	});

	it("says no output when whoami fails silently", async () => {
		const { exec } = stageExec({ whoami: { exitCode: 1, stdout: "", stderr: "" } });
		const report = await runPublish({ ...base({ HOLOCRON_NPM_TOKEN: TOKEN }), print: () => {}, exec });
		expect(report.message).toContain("no output");
	});

	it("says package, not packages, when one package is staged", async () => {
		const { exec } = stageExec();
		const lines: string[] = [];
		await runPublish({
			...base({ HOLOCRON_NPM_TOKEN: TOKEN }, { packages: TEST_PACKAGES.slice(0, 1) }),
			print: (l) => lines.push(l),
			exec,
		});
		expect(lines.join("\n")).toMatch(/staging 1 new package \(/);
	});

	it("with no token keeps the direct publish and prints no approve lines", async () => {
		const { exec, calls } = stageExec();
		const lines: string[] = [];
		const report = await runPublish({ ...base({}), print: (l) => lines.push(l), exec });
		expect(report.status).toBe("ok");
		expect(report.staged).toBeUndefined();
		expect(calls.some((c) => c.cmd === "pnpm" && c.args.includes("publish"))).toBe(true);
		expect(calls.some((c) => c.args[0] === "stage" || c.args[0] === "--version")).toBe(false);
		expect(lines.join("\n")).not.toContain("stage approve");
	});
});
