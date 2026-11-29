import type { Cache, VerifyTokenResult } from "@theholocron/cli";

/**
 * What the Turbo token is, as the plugin can say it: the team and whether the remote cache answers for it, from
 * `Cache.checkToken()`. The failure message is the check's own reason, so a token with no team names
 * `HOLOCRON_TURBO_TEAM`. The token itself never appears.
 */
export async function verifyToken(cache: Cache, team: () => string | undefined): Promise<VerifyTokenResult> {
	const check = await cache.checkToken();
	if (!check.ok) return { ok: false, message: `${check.reason}` };
	return {
		ok: true,
		subject: `team ${team()}: remote cache ${check.status}${check.readOnly ? " (read only)" : ""}`,
	};
}
