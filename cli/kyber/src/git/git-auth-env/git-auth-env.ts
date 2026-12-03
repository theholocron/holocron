/**
 * The environment that makes one `git` run send `token` to an HTTPS remote, for a checkout that holds no credential
 * (`actions/checkout` with `persist-credentials: false`). It is an `http.extraheader` set through git's own
 * environment config (`GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>`, `GIT_CONFIG_VALUE_<n>`), so the token is never in the
 * argument list, the remote's URL, `.git/config` or the text of an error. `GIT_TERMINAL_PROMPT=0` makes a refused token
 * fail at once instead of asking.
 *
 * Config entries already in `base` are kept: the new one takes the next index.
 *
 * @param token - A GitHub token (an installation token or a personal access token).
 * @param base - The environment the entry is added to. Defaults to `process.env`.
 * @returns The variables to add to the child's environment; spread over `base`.
 */
export function gitAuthEnv(
	token: string,
	// The child's own config entries are a pass-through (`GIT_CONFIG_COUNT`), not a setting this code reads.
	// eslint-disable-next-line no-restricted-properties
	base: Readonly<Record<string, string | undefined>> = process.env
): Record<string, string> {
	const count = Number.parseInt(base.GIT_CONFIG_COUNT ?? "0", 10) || 0;
	const credentials = Buffer.from(`x-access-token:${token}`).toString("base64");
	return {
		GIT_CONFIG_COUNT: String(count + 1),
		[`GIT_CONFIG_KEY_${count}`]: "http.extraheader",
		[`GIT_CONFIG_VALUE_${count}`]: `Authorization: basic ${credentials}`,
		GIT_TERMINAL_PROMPT: "0",
	};
}
