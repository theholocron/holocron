import { execFileSync } from "node:child_process";

/**
 * What git ignores under `cwd`, as paths relative to it: a folder that is wholly ignored appears once with a trailing `/`
 * (`.next/`), not file by file. `[]` outside a git checkout or when git is not installed.
 */
export const realListIgnored = (cwd: string): string[] => {
	try {
		const out = execFileSync(
			"git",
			["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"],
			{
				cwd,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"],
				maxBuffer: 64 * 1024 * 1024,
			}
		);
		return out.split("\0").filter((p) => p !== "");
	} catch {
		return [];
	}
};
