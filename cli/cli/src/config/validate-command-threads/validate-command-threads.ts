import { ConfigError } from "@theholocron/kyber/config";

import type { CommandThreadsMode, NotificationsConfig } from "../config/index.js";

/** The values `notifications.commandThreads` accepts. */
export const COMMAND_THREADS_MODES: readonly CommandThreadsMode[] = ["agents", "all", "off"];

/**
 * Check `notifications.commandThreads` (spec `tech-discord-notifications-v2`, step 7): `agents`, `all` or `off`. The
 * block itself is checked by `validateCommandLog()`, which runs first.
 *
 * @param notifications - The config's top-level `notifications` block, if it has one.
 * @throws {ConfigError} Naming the path and the allowed values.
 */
export function validateCommandThreads(notifications: NotificationsConfig | undefined): void {
	const mode: unknown = notifications?.commandThreads;
	if (mode === undefined) return;
	if (typeof mode !== "string" || !(COMMAND_THREADS_MODES as readonly string[]).includes(mode)) {
		throw new ConfigError(
			`\`notifications.commandThreads\` must be one of ${COMMAND_THREADS_MODES.map((m) => `"${m}"`).join(", ")}, got ${JSON.stringify(mode)}`
		);
	}
}
