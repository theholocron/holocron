/**
 * Why a run failed, as text for a webhook response and a check row: the message of an `Error`, and a fixed phrase for
 * anything else that was thrown. The thrown value itself is never turned into text: it can be an object that carries a
 * stack trace, and a response goes to whoever can read the delivery.
 */
export function failureReason(err: unknown): string {
	return err instanceof Error ? err.message : "a value that is not an Error was thrown";
}
