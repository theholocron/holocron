/** Replaces every occurrence of `token` in `text` with `***`, so an npm error never echoes the credential. */
export function redactToken(text: string, token: string | undefined): string {
	return token ? text.split(token).join("***") : text;
}
