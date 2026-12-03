import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

/** The step setup.sh sources (spec `tech-agent-secrets`): the real script, run in a temporary home. */
const SCRIPT = fileURLToPath(new URL("../../.humans/agent-access.sh", import.meta.url));
const TOKEN = "ops_a-service-account-token-1234";

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const mode = (path: string) => (statSync(path).mode & 0o777).toString(8);

interface Setup {
	/** `1` is `setup.sh doctor`: report only. */
	check?: 0 | 1;
	/** Whether there is a terminal to ask on. */
	interactive?: boolean;
	/** What the hidden prompt returns. */
	typed?: string;
	/** Whether `op` is installed. */
	op?: boolean;
	/** `pass` or `fail`: the fake `pnpm exec holocron doctor agent`; `undefined` for no pnpm at all. */
	doctor?: "pass" | "fail";
	/** Whether the CLI is built (`cli/cli/dist`). */
	built?: boolean;
	/** Makes the token file first, with this mode, in a directory of `dirMode`. */
	existing?: { mode: number; dirMode: number };
	/** Overrides the default path (a path under the temp home), as `HOLOCRON_AGENT_TOKEN_FILE`. */
	tokenFile?: (home: string) => string;
}

function run(setup: Setup = {}) {
	const root = mkdtempSync(join(tmpdir(), "agent-access-"));
	dirs.push(root);
	const home = join(root, "home");
	const repo = join(root, "repo");
	const bin = join(root, "bin");
	for (const dir of [home, repo, bin]) mkdirSync(dir, { recursive: true });
	if (setup.built ?? true) mkdirSync(join(repo, "cli/cli/dist"), { recursive: true });
	if (setup.op ?? true) {
		writeFileSync(join(bin, "op"), "#!/bin/bash\nexit 0\n");
		chmodSync(join(bin, "op"), 0o755);
	}
	const calls = join(root, "pnpm-calls.txt");
	if (setup.doctor) {
		writeFileSync(
			join(bin, "pnpm"),
			`#!/bin/bash\nprintf '%s\\n' "$*" >> "${calls}"\necho "doctor says: ${setup.doctor}"\nexit ${setup.doctor === "pass" ? 0 : 1}\n`
		);
		chmodSync(join(bin, "pnpm"), 0o755);
	}
	const file = setup.tokenFile ? setup.tokenFile(home) : join(home, ".config/holocron/agent.token");
	if (setup.existing) {
		const dir = join(file, "..");
		mkdirSync(dir, { recursive: true });
		writeFileSync(file, `${TOKEN}\n`);
		chmodSync(file, setup.existing.mode);
		chmodSync(dir, setup.existing.dirMode);
	}
	const body = `
set -uo pipefail
CHECK=${setup.check ?? 0}
ok() { printf 'OK    %s\\n' "$1"; }
bad() { printf 'BAD   %s\\n' "$1"; }
todo() { printf 'TODO  %s\\n' "$1"; }
have() { command -v "$1" >/dev/null 2>&1; }
. "${SCRIPT}"
agent_is_interactive() { return ${setup.interactive ? 0 : 1}; }
agent_ask_token() { agent_token='${setup.typed ?? ""}'; }
agent_access
`;
	// A PATH of the fakes and the system's tools only, so a real `op` or `pnpm` on this machine is never found.
	const result = spawnSync("bash", ["-c", body], {
		cwd: repo,
		env: {
			PATH: `${bin}:/usr/bin:/bin`,
			HOME: home,
			...(setup.tokenFile ? { HOLOCRON_AGENT_TOKEN_FILE: file } : {}),
		},
		encoding: "utf8",
	});
	return {
		out: `${result.stdout}${result.stderr}`,
		file,
		home,
		calls: existsSync(calls) ? readFileSync(calls, "utf8") : "",
	};
}

describe("the agent access step of setup.sh", () => {
	it("is skipped, with the reason, when the 1Password CLI is not installed", () => {
		const { out, file } = run({ op: false });
		expect(out).toContain("OK    agent access: skipped (the 1Password CLI is not installed");
		expect(existsSync(file)).toBe(false);
	});

	it("says no token file is fine, and makes nothing, in report-only mode", () => {
		const { out, file, home } = run({ check: 1, interactive: true, typed: TOKEN });
		expect(out).toContain("OK    agent access: no token file at");
		expect(out).toContain("optional");
		expect(existsSync(file)).toBe(false);
		expect(existsSync(join(home, ".config"))).toBe(false);
	});

	it("says the same, and asks nothing, with no terminal", () => {
		const { out, file } = run({ interactive: false, typed: TOKEN });
		expect(out).toContain("no token file at");
		expect(existsSync(file)).toBe(false);
		expect(out).not.toContain("Service Account");
	});

	it("skips when nothing is typed at the prompt", () => {
		const { out, file } = run({ interactive: true, typed: "" });
		expect(out).toContain("OK    agent access: skipped (no token given)");
		expect(existsSync(file)).toBe(false);
	});

	it("saves a typed token to a private file in a private directory, and never prints it", () => {
		const { out, file } = run({ interactive: true, typed: TOKEN, doctor: "pass" });
		expect(readFileSync(file, "utf8")).toBe(`${TOKEN}\n`);
		expect(mode(file)).toBe("600");
		expect(mode(join(file, ".."))).toBe("700");
		expect(out).toContain(`OK    saved the token to ${file} (mode 600, in a private directory)`);
		expect(out).toContain("1Password.com > Developer > Service Accounts");
		expect(out).not.toContain(TOKEN);
	});

	it("runs holocron doctor agent after saving, and shows what it said", () => {
		const { out, calls } = run({ interactive: true, typed: TOKEN, doctor: "pass" });
		expect(calls.trim()).toBe("exec holocron doctor agent");
		expect(out).toContain("OK    holocron doctor agent passed");
		expect(out).toContain("      doctor says: pass");
	});

	it("reports a doctor that found a problem as needing attention", () => {
		const { out } = run({ interactive: true, typed: TOKEN, doctor: "fail" });
		expect(out).toContain("BAD   holocron doctor agent found a problem with the agent setup");
		expect(out).toContain("      doctor says: fail");
	});

	it("does not run the doctor when the CLI is not built, or when pnpm is not there", () => {
		expect(run({ interactive: true, typed: TOKEN, doctor: "pass", built: false }).calls).toBe("");
		const noPnpm = run({ interactive: true, typed: TOKEN });
		expect(noPnpm.out).not.toContain("holocron doctor agent");
	});

	it("reports a token it could not save", () => {
		// The directory's parent is a file, so nothing can be made there.
		const { out } = run({
			interactive: true,
			typed: TOKEN,
			tokenFile: (home) => {
				writeFileSync(join(home, "afile"), "x");
				return join(home, "afile", "sub", "agent.token");
			},
		});
		expect(out).toContain("BAD   could not save the token to");
		expect(out).not.toContain(TOKEN);
	});

	it("tightens a token file and a directory that are yours and open to others, and says so", () => {
		const { out, file } = run({ existing: { mode: 0o644, dirMode: 0o755 }, doctor: "pass" });
		expect(mode(file)).toBe("600");
		expect(mode(join(file, ".."))).toBe("700");
		expect(out).toContain(`OK    tightened ${file} to mode 600`);
		expect(out).toContain("to mode 700");
	});

	it("leaves a file that is already private alone, says nothing about modes, and checks it", () => {
		const { out, file, calls } = run({ existing: { mode: 0o600, dirMode: 0o700 }, doctor: "pass" });
		expect(readFileSync(file, "utf8")).toBe(`${TOKEN}\n`);
		expect(out).not.toContain("tightened");
		expect(calls.trim()).toBe("exec holocron doctor agent");
	});

	it("never changes a mode in report-only mode, and still runs the doctor, which reports it", () => {
		const { out, file, calls } = run({ check: 1, existing: { mode: 0o644, dirMode: 0o755 }, doctor: "fail" });
		expect(mode(file)).toBe("644");
		expect(out).not.toContain("tightened");
		expect(out).toContain("BAD   holocron doctor agent found a problem");
		expect(calls.trim()).toBe("exec holocron doctor agent");
	});

	it("never overwrites a token that is there", () => {
		const { file } = run({ existing: { mode: 0o600, dirMode: 0o700 }, interactive: true, typed: "ops_another" });
		expect(readFileSync(file, "utf8")).toBe(`${TOKEN}\n`);
	});

	it("uses HOLOCRON_AGENT_TOKEN_FILE for the path", () => {
		const { out, file, home } = run({
			interactive: true,
			typed: TOKEN,
			tokenFile: (h) => join(h, "elsewhere", "agent.token"),
		});
		expect(file).toBe(join(home, "elsewhere", "agent.token"));
		expect(readFileSync(file, "utf8")).toBe(`${TOKEN}\n`);
		expect(out).toContain(`saved the token to ${file}`);
	});
});
