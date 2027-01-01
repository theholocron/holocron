import { join } from "node:path";

import type { AppleContext, AscCredentials } from "./context.js";
import { normalizePrivateKey } from "./private-key.js";

/** The arguments that hand Xcode the key as a file. They hold a path, never the key. */
export function authArgs(credentials: Pick<AscCredentials, "keyId" | "issuerId">, keyPath: string): string[] {
	return [
		"-authenticationKeyPath",
		keyPath,
		"-authenticationKeyID",
		credentials.keyId,
		"-authenticationKeyIssuerID",
		credentials.issuerId,
	];
}

/**
 * Gives Xcode the team's key as a file, for as long as `use` runs and no longer. Xcode wants a file where the key is a
 * value, so it is written to a new private folder (mode 0700, the file 0600), and the folder is removed when `use` ends,
 * when it throws, and when the process is told to stop (Ctrl-C and the like). The key is never printed and never goes in
 * the repository. Anything else that must stay private for the run (the export options) may be written beside it.
 *
 * @param ctx - The machine.
 * @param privateKey - The `.p8` file's text.
 * @param use - What runs with the folder and the key's path.
 */
export async function withPrivateKey<T>(
	ctx: AppleContext,
	privateKey: string,
	use: (folder: string, keyPath: string) => Promise<T>
): Promise<T> {
	const folder = await ctx.files.makeTempDir("holocron-apple-key-");
	const stopListening = ctx.asc.onStop(() => ctx.files.removeNow(folder));
	try {
		const keyPath = join(folder, "AuthKey.p8");
		await ctx.files.writePrivate(keyPath, normalizePrivateKey(privateKey));
		return await use(folder, keyPath);
	} finally {
		stopListening();
		await ctx.files.remove(folder);
	}
}
