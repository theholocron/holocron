import type { Logger } from "@theholocron/observability/core";

import { formatLogLine } from "../format-log-line/index.js";
import { pushToLogTap } from "../log-tap/index.js";

/**
 * Wrap a logger so that each `info`, `warn` and `error` call is also copied, as one formatted line, to the log tap
 * (`setLogTap()`), which a command thread streams to Discord (spec `tech-discord-notifications-v2`, step 7). The
 * wrapped logger writes exactly what the original writes; a child is wrapped too, so a line from any module is seen.
 * `debug` is never copied.
 *
 * @param inner - The logger to wrap.
 */
export function tapLogger(inner: Logger): Logger {
	const copy = (level: "info" | "warn" | "error", objOrMsg: Record<string, unknown> | string, msg?: string): void => {
		const line = formatLogLine(level, objOrMsg, msg);
		if (line) pushToLogTap(line);
	};
	return {
		debug: (objOrMsg: Record<string, unknown> | string, msg?: string) =>
			(inner.debug as (a: Record<string, unknown> | string, b?: string) => void)(objOrMsg, msg),
		info: (objOrMsg: Record<string, unknown> | string, msg?: string) => {
			(inner.info as (a: Record<string, unknown> | string, b?: string) => void)(objOrMsg, msg);
			copy("info", objOrMsg, msg);
		},
		warn: (objOrMsg: Record<string, unknown> | string, msg?: string) => {
			(inner.warn as (a: Record<string, unknown> | string, b?: string) => void)(objOrMsg, msg);
			copy("warn", objOrMsg, msg);
		},
		error: (objOrMsg: Record<string, unknown> | string, msg?: string) => {
			(inner.error as (a: Record<string, unknown> | string, b?: string) => void)(objOrMsg, msg);
			copy("error", objOrMsg, msg);
		},
		child: (bindings) => tapLogger(inner.child(bindings)),
		flush: () => inner.flush(),
	};
}
