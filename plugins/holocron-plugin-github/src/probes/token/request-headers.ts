/** The headers every request of the `token` probe sends: the token, GitHub's JSON media type and API version. */
export function requestHeaders(token: string): Record<string, string> {
	return {
		authorization: `Bearer ${token}`,
		accept: "application/vnd.github+json",
		"x-github-api-version": "2022-11-28",
		"user-agent": "holocron-probe",
	};
}
