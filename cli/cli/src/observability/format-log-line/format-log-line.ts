import { redact } from "@theholocron/observability/core";

/** The longest message a thread line keeps, in characters. */
const MAX_MESSAGE_CHARS = 300;

/** The most numeric fields a thread line names. */
const MAX_FIELDS = 6;

/**
 * One log call as a single line for a Discord thread: `[warn] message (count=3, status=200)`. Only what is safe to show
 * by name: the level, the message (scrubbed with the logger's own token-shape `redact()`, collapsed to one line and cut
 * to 300 characters) and the names and values of the numeric fields; a string, an object or a flag value in the context
 * is never read. A call with no message, and the step 6 `command_run` event (the thread ends with its own status line),
 * give no line.
 *
 * @param level - `info`, `warn` or `error`.
 * @param objOrMsg - The call's context object, or its bare message.
 * @param msg - The message that goes with a context object.
 */
export function formatLogLine(
	level: "info" | "warn" | "error",
	objOrMsg: Record<string, unknown> | string,
	msg?: string
): string | undefined {
	const context = typeof objOrMsg === "string" ? {} : objOrMsg;
	const message = typeof objOrMsg === "string" ? objOrMsg : msg;
	if (!message || context.event === "command_run") return undefined;
	const text = redact(message).replace(/\s+/g, " ").trim().slice(0, MAX_MESSAGE_CHARS);
	if (!text) return undefined;
	const fields = Object.entries(context)
		.filter(([, value]) => typeof value === "number" && Number.isFinite(value))
		.slice(0, MAX_FIELDS)
		.map(([name, value]) => `${name.replace(/[^\w.-]/g, "_")}=${String(value)}`);
	return `[${level}] ${text}${fields.length > 0 ? ` (${fields.join(", ")})` : ""}`;
}
