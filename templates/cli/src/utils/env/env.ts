import fs from "node:fs";

import { createEnvParser, type EnvParser } from "@theholocron/env-utils";

// The namespace(s) this CLI uses for its env vars.
// Must match the `env.namespaces` array in holocron.config.ts so that
// tooling and runtime stay in sync.
// Add org-wide prefixes before the project-specific one:
//   ["HOLOCRON", "CLI_TEMPLATE"]  →  HOLOCRON_* as defaults, CLI_TEMPLATE_* overrides
const NAMESPACES = ["HOLOCRON", "CLI_TEMPLATE"] as const;

export const parser: EnvParser = createEnvParser({
	appName: "cli-template",
	namespaces: [...NAMESPACES],
});

const ENV_CONF = `${process.cwd()}/.env`;

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const LINE_RE = /^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)=/;

/**
 * Writes env vars back to the .env file (used by `conf` commands).
 *
 * The file is edited in place: a variable that is already there is replaced where it stands, a new one is
 * added at the end, and comments, blank lines and every other variable are kept. A name that is not a valid
 * variable name, or a value with a line break (which would become a variable of its own), is refused. The
 * new content goes to a temporary file that is then renamed over `.env`, so a failed write leaves the
 * old file as it was.
 */
export const writeEnv = (obj: Record<string, string>): [Error | null, boolean] => {
	const tmp = `${ENV_CONF}.${process.pid}.tmp`;
	try {
		for (const [key, value] of Object.entries(obj)) {
			if (!NAME_RE.test(key)) throw new Error(`Invalid variable name: ${key}`);
			if (/[\r\n]/.test(value)) throw new Error(`The value of ${key} must not contain a line break`);
		}

		const exists = fs.existsSync(ENV_CONF);
		const lines = exists ? fs.readFileSync(ENV_CONF, "utf8").split(/\r?\n/) : [];
		if (lines.at(-1) === "") lines.pop();

		const seen = new Set<string>();
		const out = lines.map((line) => {
			const match = LINE_RE.exec(line);
			const key = match?.[2];
			if (match && key !== undefined && Object.hasOwn(obj, key)) {
				seen.add(key);
				return `${match[1]}${key}=${obj[key]}`;
			}
			return line;
		});
		for (const [key, value] of Object.entries(obj)) {
			if (!seen.has(key)) out.push(`${key}=${value}`);
		}

		// .env holds secrets: keep the file's own mode, and make a new one readable by its owner only.
		const mode = exists ? fs.statSync(ENV_CONF).mode & 0o777 : 0o600;
		fs.writeFileSync(tmp, `${out.join("\n")}\n`, { mode });
		fs.renameSync(tmp, ENV_CONF);
		return [null, true];
	} catch (err) {
		try {
			fs.rmSync(tmp, { force: true });
		} catch {
			// the temporary file is best-effort cleanup
		}
		return [err as Error, false];
	}
};

export const env = {
	parser,
	write: writeEnv,
};
