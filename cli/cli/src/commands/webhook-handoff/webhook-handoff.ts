/**
 * Hand the webhook URLs of channels that ask for it (`webhook: { handOff: true }`) to 1Password. A webhook URL is a
 * credential (it lets anyone post as the channel) and the CLI cannot write to a 1Password Environment, so the hand-off
 * is the private import file the heartbeats use: `.holocron/.private/.credentials`, mode 0600, never overwritten,
 * deleted once the import is done. The lines go only to that file: nothing here prints, logs or returns a URL.
 */
import { dotenvLine, finishCredentialsFile, isGitIgnored, writeCredentialsFile } from "@theholocron/kyber/secrets";
import { errorMessage } from "@theholocron/misc-utils";

import { ignoreAdvice, resolveCredentialsFile } from "../../private-dir/index.js";
import type { HandOffWebhooksInput, HandOffWebhooksResult } from "./webhook-handoff.type.js";

export async function handOffWebhooks(input: HandOffWebhooksInput): Promise<HandOffWebhooksResult> {
	const { print } = input;
	const fail = (reason: string, ...message: string[]): HandOffWebhooksResult => {
		for (const line of message) print(line);
		return { status: "fail", written: [], reason };
	};
	if (input.webhooks.length === 0) return { status: "skip", written: [], reason: "no webhook to hand over" };

	const lines = new Map<string, string>();
	for (const hook of input.webhooks) {
		if (lines.has(hook.secret)) return fail("collision", `two channels hand over ${hook.secret}: rename one`);
		const line = dotenvLine(hook.secret, hook.url);
		if (line === null) return fail("unsupported", `${hook.secret}: its address is not one a dotenv file can carry`);
		lines.set(hook.secret, line);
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
				? `refusing to write webhook URLs to ${file}: git does not ignore it, so it could be committed`
				: `refusing to write webhook URLs to ${file}: git could not say whether it ignores it`,
			ignoreAdvice(target.isDefault, "choose a path outside the repository")
		);
	}
	const names = [...lines.keys()].sort();
	let identity;
	try {
		identity = (input.writeFile ?? writeCredentialsFile)(
			file,
			`${names.map((n) => lines.get(n)).join("\n")}\n`,
			false
		);
	} catch (err) {
		return fail(
			"write",
			`could not write ${file}: ${errorMessage(err)}`,
			"an existing file is never overwritten: finish importing it, delete it, then run setup again"
		);
	}
	print(`wrote ${names.length} webhook URL(s) for import: ${names.join(", ")}`);
	print("import them into the 1Password Environment of the layer that posts to the channel (for example `agent`)");
	const cleaned = await finishCredentialsFile({
		path: file,
		identity,
		print,
		holds: "the channels' webhook URLs",
		importHint:
			"import it in the 1Password app: Developer, View Environments, the layer's Environment, Import .env file",
		keep: input.keep,
		interactive: input.interactive,
		shred: input.shred,
		waitForImport: input.waitForImport,
	});
	return cleaned ? { status: "ok", written: names } : { status: "fail", written: names, reason: "file-left" };
}
