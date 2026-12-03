/**
 * Hand several secrets to a person for import into a vault in one file: the multi-line sibling of `handOffSecret()`,
 * for `holocron new instance` (spec `tech-new-instance-command`). The CLI cannot write to a 1Password Environment, so the
 * hand-off is the private import file, the way `export tokens` and the heartbeat hand-off do it
 * (`.holocron/.private/.credentials`, mode 0600, never overwritten, refused unless git says it ignores it, refused on
 * Windows, deleted once the import is done). The values go only to that file: nothing here prints, logs or returns one.
 */
import { dotenvLine, finishCredentialsFile, isGitIgnored, writeCredentialsFile } from "@theholocron/kyber/secrets";
import { errorMessage } from "@theholocron/misc-utils";

import { ignoreAdvice, resolveCredentialsFile } from "../../private-dir/index.js";
import type { HandOffSecretsInput, HandOffSecretsResult } from "./secrets-handoff.type.js";

/** A name a dotenv file can carry and a shell can export. */
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

export async function handOffSecrets(input: HandOffSecretsInput): Promise<HandOffSecretsResult> {
	const { print, entries } = input;
	const fail = (reason: string, ...message: string[]): HandOffSecretsResult => {
		for (const line of message) print(line);
		return { status: "fail", written: [], reason };
	};
	if (entries.length === 0) return fail("empty", "nothing to hand over");

	const lines: string[] = [];
	const names: string[] = [];
	const blank: string[] = [];
	for (const { name, value } of entries) {
		if (!NAME.test(name)) return fail("name", `"${name}" is not a name a variable can carry`);
		if (names.includes(name)) return fail("duplicate", `${name} is listed twice: a name is handed over once`);
		// An empty value is a placeholder, not a missing one: `dotenvLine()` writes it as a bare `NAME=`, which the import
		// reads as a blank variable for a person to fill in.
		const line = dotenvLine(name, value);
		if (line === null) return fail("unsupported", `${name}: its value is not one a dotenv file can carry`);
		lines.push(line);
		names.push(name);
		if (value === "") blank.push(name);
	}

	if ((input.platform ?? process.platform) === "win32") {
		return fail("windows", "cannot make the file private on Windows: its mode bits are not enforced");
	}
	const target = resolveCredentialsFile(input.base, undefined, input.makeDir);
	const file = target.path;
	// Only a positive answer lets the file be written: if git cannot say, it might be committed.
	const git = (input.isIgnored ?? isGitIgnored)(file);
	if (git === "tracked" || git === "unknown") {
		return fail(
			"not-ignored",
			git === "tracked"
				? `refusing to write secrets to ${file}: git does not ignore it, so it could be committed`
				: `refusing to write secrets to ${file}: git could not say whether it ignores it`,
			ignoreAdvice(target.isDefault, "choose a path outside the repository")
		);
	}
	let identity;
	try {
		identity = (input.writeFile ?? writeCredentialsFile)(file, `${lines.join("\n")}\n`, false);
	} catch (err) {
		return fail(
			"write",
			`could not write ${file}: ${errorMessage(err)}`,
			"an existing file is never overwritten: finish importing it, delete it, then run the command again"
		);
	}
	print(`wrote ${names.length} name(s) for import: ${names.join(", ")}`);
	if (blank.length > 0)
		print(`${blank.join(", ")} ${blank.length === 1 ? "is" : "are"} blank: fill in after the import`);
	const where = input.environment ? `the \`${input.environment}\` Environment` : "the Environment that holds them";
	const cleaned = await finishCredentialsFile({
		path: file,
		identity,
		print,
		holds: "the new values",
		importHint: `import it in the 1Password app: Developer, View Environments, ${where}, Import .env file`,
		keep: input.keep,
		interactive: input.interactive,
		shred: input.shred,
		waitForImport: input.waitForImport,
	});
	return cleaned ? { status: "ok", written: names } : { status: "fail", written: names, reason: "file-left" };
}
