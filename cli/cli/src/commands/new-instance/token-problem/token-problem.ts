import type { TokenGuide } from "../../instance-token-guide/instance-token-guide.type.js";

/**
 * One line a person can act on for a token they have to make: the variable, where it is made, what it must have and what
 * it must not, and which layer's rules those are. A token no plugin declares says so, because nothing more is known.
 * Names and addresses only.
 */
export function tokenProblem(guide: TokenGuide): string {
	if (!guide.declared) return `${guide.name}: no plugin declares it, so make it where it comes from`;
	const where = guide.page ? `make it at ${guide.page}` : "its plugin names no page to make it at";
	const needs = guide.required.length > 0 ? `; it needs ${guide.required.join(", ")}` : "";
	const avoids = guide.absent.length > 0 ? `; it must not have ${guide.absent.join(", ")}` : "";
	const from = guide.from ? ` (the ${guide.from} layer's rules)` : "";
	return `${guide.name}: ${where}${needs}${avoids}${from}`;
}
