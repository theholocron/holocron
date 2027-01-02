import { refuse } from "./refuse.js";

/**
 * Require an actual string that can be rendered as a literal in an Actions workflow.
 *
 * @param data - The configuration to read.
 * @param name - The expected field name.
 * @param pattern - The allowlist pattern for this literal.
 */
export function field(data: Record<string, unknown>, name: string, pattern: RegExp): string {
	const value = data[name];
	if (typeof value !== "string" || value.trim() !== value || !pattern.test(value)) {
		return refuse(`provide a valid literal \`${name}\``);
	}
	return value;
}
