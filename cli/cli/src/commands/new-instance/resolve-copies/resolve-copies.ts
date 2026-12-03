import type { InstanceInput } from "../../instance-inputs/instance-inputs.type.js";
import type { EnvironmentRead } from "../run-new-instance/run-new-instance.type.js";

/**
 * Settles which `copy` names can be copied. A name already in the instance's Environment is left as it is (a value is
 * never overwritten). One the `prod` Environment holds with a value that is not concealed is copied. Any other, whether
 * the Environment cannot be read, holds no such name, holds it blank or conceals it, becomes a person's input, with the
 * reason, so the run neither guesses nor reads a concealed value.
 *
 * @param inputs - `instanceInputs()`.
 * @param read - The `prod` Environment read with the `copy` names' values, or `undefined` when no name needed a copy.
 * @param has - Whether the instance's own Environment already holds a name with a value.
 * @param from - The `prod` Environment's name, for the reasons.
 * @returns The inputs with unavailable copies turned into `person`, the values to write by name, and why each was turned.
 */
export function resolveCopies(
	inputs: InstanceInput[],
	read: EnvironmentRead | undefined,
	has: (name: string) => boolean,
	from: string
): { inputs: InstanceInput[]; values: Map<string, string>; demoted: { name: string; why: string }[] } {
	const values = new Map<string, string>();
	const demoted: { name: string; why: string }[] = [];
	const settled = inputs.map((input): InstanceInput => {
		if (input.source !== "copy" || has(input.name)) return input;
		const why = whyNot(input.name, read, from);
		if (typeof why === "string") {
			demoted.push({ name: input.name, why });
			return { name: input.name, source: "person" };
		}
		values.set(input.name, why.value);
		return input;
	});
	return { inputs: settled, values, demoted };
}

/** The reason a name cannot be copied, or its value. */
function whyNot(name: string, read: EnvironmentRead | undefined, from: string): string | { value: string } {
	if (!read || read.status === "unreadable") {
		return `${from} could not be read${read ? `: ${read.reason}` : ""}`;
	}
	if (read.status === "missing") return `${from} does not exist`;
	const entry = read.entries[name];
	if (!entry) return `${from} holds no ${name}`;
	if (entry.concealed) return `${name} is concealed in ${from}, and a concealed value is never copied`;
	if (entry.blank || entry.value === undefined) return `${name} is blank in ${from}`;
	return { value: entry.value };
}
