import { dirname, join } from "node:path";

import type { AgentTokenResult, TokenFileFs } from "./agent-token-file.type.js";

/** Where the Service Account's token is kept when `HOLOCRON_AGENT_TOKEN_FILE` does not say, under the home directory. */
const DEFAULT_PATH = join(".config", "holocron", "agent.token");

/**
 * The path of the agent's Service Account token file: `HOLOCRON_AGENT_TOKEN_FILE` when it is set, else
 * `~/.config/holocron/agent.token` (spec `tech-agent-secrets`). A path outside every repository, so git never sees it.
 *
 * @param env - The process environment.
 * @param home - The user's home directory.
 */
export function agentTokenPath(env: Record<string, string | undefined>, home: string): string {
	const named = env["HOLOCRON_AGENT_TOKEN_FILE"];
	return named !== undefined && named !== "" ? named : join(home, DEFAULT_PATH);
}

/** Whether anyone but the owner may read, write or run it. */
function openToOthers(mode: number): boolean {
	return (mode & 0o077) !== 0;
}

function octal(mode: number): string {
	return (mode & 0o777).toString(8).padStart(3, "0");
}

/**
 * Reads the Service Account's token from its file, after refusing a file anyone else could read or have written: it must
 * be the file itself (no link), owned by the running user, mode 0600, in a directory only that user may use. The token is
 * the one secret that cannot be in 1Password, so the file is held to the protections of the other hand-offs and nothing
 * here prints, logs or returns it except in the `ok` result the caller hands straight to the one read that needs it. The
 * reasons name paths and modes, never the token.
 *
 * @param path - From {@link agentTokenPath}.
 * @param fs - The file system and the user, replaceable in a test.
 */
export function readAgentToken(path: string, fs: TokenFileFs): AgentTokenResult {
	const fail = (reason: string): AgentTokenResult => ({ status: "fail", path, reason });
	if (fs.platform === "win32") return fail("cannot make a file private on Windows: its mode bits are not enforced");
	const file = fs.lstat(path);
	if (!file) {
		return {
			status: "fail",
			path,
			reason: `no token file at ${path}: make the Service Account's token and save it there (mode 0600), or set HOLOCRON_AGENT_TOKEN_FILE`,
			missing: true,
		};
	}
	if (file.isSymbolicLink())
		return fail("it is a link: it must be the file itself, so nothing can swap what it points at");
	if (!file.isFile()) return fail("it is not a regular file");
	if (fs.uid !== undefined && file.uid !== fs.uid) return fail("it is not owned by the user running this command");
	if (openToOthers(file.mode)) {
		return fail(`its mode is ${octal(file.mode)}: it must be 600, with no access for the group or anyone else`);
	}
	const directory = fs.lstat(dirname(path));
	if (!directory || !directory.isDirectory()) return fail("its directory is not a directory");
	if (fs.uid !== undefined && directory.uid !== fs.uid) {
		return fail("its directory is not owned by the user running this command");
	}
	if (openToOthers(directory.mode)) {
		return fail(
			`its directory's mode is ${octal(directory.mode)}: it must be 700, so no one else can replace the file`
		);
	}
	const token = fs.readFile(path).trim();
	if (token === "") return fail("it is empty");
	return { status: "ok", path, token, ...(file.mtimeMs === undefined ? {} : { modifiedAt: new Date(file.mtimeMs) }) };
}
