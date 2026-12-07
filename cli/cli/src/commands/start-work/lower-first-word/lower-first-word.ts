/**
 * Lower-cases the first letter of a commit subject so commitlint's `subject-case` rule accepts it (#3099). The rule
 * rejects any subject that starts with a capital letter, an acronym or a name too: `PR titles` and `CodeQL runs` fail
 * just as `Add it` does, and `pR titles` and `codeQL runs` pass. So the first letter is lowered whatever the word, and
 * only the first letter: the rest of the word keeps its case. A subject that starts with a digit (`1Password`) or a
 * lower-case letter already passes and is left alone.
 */
export function lowerFirstWord(subject: string): string {
	if (!/^[A-Z]/.test(subject)) return subject;
	return subject.charAt(0).toLowerCase() + subject.slice(1);
}
