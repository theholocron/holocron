import { describe, expect, it } from "vitest";

import { agentTokenPath, readAgentToken } from "./agent-token-file.js";
import type { TokenFileFs, TokenFileStat } from "./agent-token-file.type.js";

const FILE = "/home/me/.config/holocron/agent.token";
const DIR = "/home/me/.config/holocron";
const SECRET = "ops_the-token-itself";

const stat = (
	over: Partial<{ kind: "file" | "dir" | "link" | "other"; mode: number; uid: number }> = {}
): TokenFileStat => {
	const kind = over.kind ?? "file";
	return {
		isFile: () => kind === "file",
		isDirectory: () => kind === "dir",
		isSymbolicLink: () => kind === "link",
		mode: over.mode ?? 0o100600,
		uid: over.uid ?? 501,
	};
};

function fsOf(
	entries: Record<string, TokenFileStat | undefined>,
	over: Partial<TokenFileFs> & { text?: string } = {}
): TokenFileFs {
	return {
		platform: "darwin",
		uid: 501,
		lstat: (path) => entries[path],
		readFile: () => over.text ?? `${SECRET}\n`,
		...over,
	};
}

const good = () => ({ [FILE]: stat(), [DIR]: stat({ kind: "dir", mode: 0o040700 }) });

describe("agentTokenPath", () => {
	it("is under ~/.config/holocron by default", () => {
		expect(agentTokenPath({}, "/home/me")).toBe(FILE);
	});

	it("takes HOLOCRON_AGENT_TOKEN_FILE when it is set and not empty", () => {
		expect(agentTokenPath({ HOLOCRON_AGENT_TOKEN_FILE: "/secure/agent.token" }, "/home/me")).toBe(
			"/secure/agent.token"
		);
		expect(agentTokenPath({ HOLOCRON_AGENT_TOKEN_FILE: "" }, "/home/me")).toBe(FILE);
	});
});

describe("readAgentToken", () => {
	it("gives the trimmed token from a private file in a private directory", () => {
		expect(readAgentToken(FILE, fsOf(good()))).toEqual({ status: "ok", path: FILE, token: SECRET });
	});

	it("accepts a file owned by anyone when the platform names no user", () => {
		const fs = fsOf(
			{ [FILE]: stat({ uid: 7 }), [DIR]: stat({ kind: "dir", mode: 0o040700, uid: 7 }) },
			{ uid: undefined }
		);
		expect(readAgentToken(FILE, fs).status).toBe("ok");
	});

	const refused: [string, ReturnType<typeof fsOf>, RegExp][] = [
		["Windows", fsOf(good(), { platform: "win32" }), /Windows/],
		["a missing file", fsOf({}), /no token file at .*agent\.token.*HOLOCRON_AGENT_TOKEN_FILE/],
		["a link", fsOf({ ...good(), [FILE]: stat({ kind: "link" }) }), /it is a link/],
		["a directory in its place", fsOf({ ...good(), [FILE]: stat({ kind: "other" }) }), /not a regular file/],
		["another owner", fsOf({ ...good(), [FILE]: stat({ uid: 0 }) }), /not owned by the user/],
		[
			"a group-readable mode",
			fsOf({ ...good(), [FILE]: stat({ mode: 0o100640 }) }),
			/its mode is 640: it must be 600/,
		],
		["a world-readable mode", fsOf({ ...good(), [FILE]: stat({ mode: 0o100644 }) }), /its mode is 644/],
		["no directory", fsOf({ [FILE]: stat() }), /directory is not a directory/],
		[
			"a directory that is a file",
			fsOf({ ...good(), [DIR]: stat({ kind: "file" }) }),
			/directory is not a directory/,
		],
		[
			"a directory of another owner",
			fsOf({ ...good(), [DIR]: stat({ kind: "dir", mode: 0o040700, uid: 0 }) }),
			/directory is not owned by the user/,
		],
		[
			"a directory others may use",
			fsOf({ ...good(), [DIR]: stat({ kind: "dir", mode: 0o040755 }) }),
			/directory's mode is 755: it must be 700/,
		],
		["an empty file", fsOf(good(), { text: "  \n" }), /it is empty/],
	];

	it("says a file that is not there is missing, and no other refusal is", () => {
		expect(readAgentToken(FILE, fsOf({}))).toMatchObject({ status: "fail", missing: true });
		for (const [, fs] of refused.filter(([name]) => name !== "a missing file")) {
			expect(readAgentToken(FILE, fs)).not.toHaveProperty("missing");
		}
	});

	it.each(refused)("refuses %s, and names the path, never the token", (_name, fs, reason) => {
		const result = readAgentToken(FILE, fs);
		expect(result.status).toBe("fail");
		expect((result as { reason: string }).reason).toMatch(reason);
		expect(JSON.stringify(result)).not.toContain(SECRET);
		expect(result.path).toBe(FILE);
	});
});
