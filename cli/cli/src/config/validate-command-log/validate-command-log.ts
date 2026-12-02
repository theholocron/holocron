import { ConfigError } from "@theholocron/kyber/config";

import type { CommandLogMode, NotificationsConfig } from "../config/index.js";

/** The values `notifications.commandLog` accepts. */
export const COMMAND_LOG_MODES: readonly CommandLogMode[] = ["agents", "all", "off"];

/**
 * Check `notifications.commandLog` (spec `tech-discord-notifications-v2`, step 6): `agents`, `all` or `off`.
 *
 * @param notifications - The config's top-level `notifications` block, if it has one.
 * @throws {ConfigError} Naming the path and the allowed values.
 */
export function validateCommandLog(notifications: NotificationsConfig | undefined): void {
	if (notifications === undefined) return;
	if (typeof notifications !== "object" || notifications === null || Array.isArray(notifications)) {
		throw new ConfigError('`notifications` must be an object (for example `{ commandLog: "agents" }`)');
	}
	const mode: unknown = notifications.commandLog;
	if (mode === undefined) return;
	if (typeof mode !== "string" || !(COMMAND_LOG_MODES as readonly string[]).includes(mode)) {
		throw new ConfigError(
			`\`notifications.commandLog\` must be one of ${COMMAND_LOG_MODES.map((m) => `"${m}"`).join(", ")}, got ${JSON.stringify(mode)}`
		);
	}
}
