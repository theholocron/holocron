type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** The permission rule that refuses Claude's read tool a path. */
export const denyReadRule = (path: string): string => `Read(${path})`;

/**
 * `settings` with a `Read(<path>)` rule in `permissions.deny` for each path (spec `tech-agent-secrets`), and everything
 * else in it exactly as it was, the rules already there included. A rule that is already listed is not added again, so a
 * second run changes nothing. Throws on a file whose shape cannot hold the rules (`permissions` that is not an object,
 * `permissions.deny` that is not a list), so a hand-edited file is never silently replaced.
 *
 * @param settings - The parsed `.claude/settings.json`.
 * @param paths - The paths an agent may not read, such as `~/.config/holocron/**`.
 */
export function withDenyRead(settings: unknown, paths: readonly string[]): Json {
	if (!isObject(settings)) throw new Error("the settings file is not a JSON object");
	const permissions = settings.permissions ?? {};
	if (!isObject(permissions)) throw new Error("`permissions` in the settings file is not an object");
	const listed = permissions.deny ?? [];
	if (!Array.isArray(listed)) throw new Error("`permissions.deny` in the settings file is not a list");
	const deny: unknown[] = listed;
	const missing = paths.map(denyReadRule).filter((rule) => !deny.includes(rule));
	if (missing.length === 0) return settings;
	return { ...settings, permissions: { ...permissions, deny: [...deny, ...missing] } };
}
