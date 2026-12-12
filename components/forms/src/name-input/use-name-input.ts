import * as React from "react";

import type { NameField, NameInputProps } from "./name-input";

/**
 * The state of the two name inputs: they start from `user.name`, keep their own value and report every change.
 *
 * @param props - The props of `NameInput`.
 * @returns The `first` and `last` values and `change(field, value)`, which stores the value and calls `onChange`.
 */
export function useNameInput({ user, index, onChange }: NameInputProps) {
	const [values, setValues] = React.useState<Record<NameField, string>>({
		"name.first": user.name?.first ?? "",
		"name.last": user.name?.last ?? "",
	});

	const change = (field: NameField, value: string) => {
		setValues((current) => ({ ...current, [field]: value }));
		onChange(field, value, index);
	};

	return { change, first: values["name.first"], last: values["name.last"] };
}
