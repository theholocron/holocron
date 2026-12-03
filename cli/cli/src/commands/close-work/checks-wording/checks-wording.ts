import type { ChecksWording } from "./checks-wording.type.js";

/**
 * The words `close work` uses for the checks it waits on: the `ci / Required checks` aggregate where a repo posts one,
 * "the required checks" where `ci.aggregate` is `none`. The aggregate's words are exactly what the command always
 * printed.
 */
export function checksWording(noAggregate: boolean): ChecksWording {
	if (noAggregate) {
		return {
			id: "required checks",
			subject: "the required checks",
			are: "are",
			they: "they are",
			unknown: "not known yet (none is listed, or the state could not be read)",
		};
	}
	return {
		id: "ci / Required checks",
		subject: "ci / Required checks",
		are: "is",
		they: "it is",
		unknown: "not posted yet",
	};
}
