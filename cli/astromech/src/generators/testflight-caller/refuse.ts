/**
 * Reject an unsafe native delivery declaration.
 *
 * @param message - The actionable configuration issue.
 */
export function refuse(message: string): never {
	throw new Error(`deploy-testflight: ${message}`);
}
