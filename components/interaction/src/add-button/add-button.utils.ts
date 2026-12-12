/**
 * What was thrown, as an `Error`.
 *
 * @param value - Anything a `throw` or a rejected promise can carry.
 * @returns `value` itself when it is an `Error`, otherwise an `Error` whose message is its text.
 */
export function toError(value: unknown): Error {
	return value instanceof Error ? value : new Error(String(value));
}
