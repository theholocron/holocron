import type { CredentialsLoadFailure } from "./credentials-failure-hints.type.js";

/**
 * Says, in words a person can act on, why a `credentials` provider (1Password through `op`) could not be read (#3063).
 * A token lookup walks `--token`, the environment, `.env`, the `credentials` providers and then the keyring; when a
 * provider cannot be read the loader records the failure and the keyring is still tried, so a stale keyring token can
 * answer and the vendor rejects it. The rejection reads as a bad token in the vault when the vault was never read.
 * The note names each failed provider and the cause the loader can tell apart: more than one account, `op` not signed
 * in, a locked app, an Environment that does not exist, or (anything else) the provider's own message. Only
 * `credentials` failures are described, and the text never carries a token.
 *
 * @param failures - the loader's `loadFailures()`
 * @returns one line for a failing check to carry, or `undefined` when no `credentials` provider failed
 */
export function credentialsFailureNote(failures: readonly CredentialsLoadFailure[]): string | undefined {
	const hints = failures
		.filter((f) => f.key === "credentials")
		.map((f) => `${f.provider}: ${describeCause(f.error.message)}`);
	if (hints.length === 0) return undefined;
	return `${hints.join("; ")}. The credentials provider was skipped and the lookup went on, so the token that was judged may have come from the keyring and not from there`;
}

function describeCause(message: string): string {
	if (/multiple accounts|more than one account|--account|OP_ACCOUNT/i.test(message)) {
		return "more than one 1Password account is signed in and none was chosen, so nothing was read; set OP_ACCOUNT (or the plugin's `account` option)";
	}
	if (/not signed in|signin|sign in|no accounts? (are )?configured|session expired/i.test(message)) {
		return "`op` is not signed in, so nothing was read; run `op signin` (or unlock the 1Password app) and run the command again";
	}
	if (/locked|biometric|authorization (prompt )?(was )?(denied|dismissed|cancelled)|user cancel/i.test(message)) {
		return "the 1Password app is locked or the unlock was refused, so nothing was read; unlock it and run the command again";
	}
	const missing = /has no Environment named (.+)$/.exec(message);
	if (missing) {
		return `the Environment ${missing[1]} does not exist in 1Password, so nothing was read; make it or fix \`credentials.environment\``;
	}
	if (/no `environment` option/.test(message)) {
		return `${message}; set it so the vault can be read`;
	}
	return `it could not be read (${message})`;
}
