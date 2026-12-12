import * as React from "react";
import { Input } from "tamagui";

import { Field } from "../field";
import { useNameInput } from "./use-name-input";

/**
 * A person, as far as the form components are concerned. Only `name.first` is required.
 *
 * @example
 * const user: User = { name: { first: "Leia", last: "Organa" }, email: "leia@alderaan.example" };
 */
export type User = {
	/** The person's name. */
	name: {
		/** The given name. */
		first: string;
		/** The family name. */
		last?: string;
	};
	/** An email address. */
	email?: string;
	/** The age in years. */
	age?: number;
};

/**
 * The fields of a {@link User} that {@link NameInput} edits, as dotted paths.
 */
export type NameField = "name.first" | "name.last";

/**
 * The props of {@link NameInput}.
 */
export interface NameInputProps {
	/** The person whose name is edited. Its `name` is read once, as the starting value of the two inputs. */
	user: Partial<User>;
	/** Identifies this instance when several name inputs sit in one form; handed back as the third argument of `onChange`. */
	index?: number;
	/**
	 * Called on every change of either input, with the dotted path of the field (`name.first` or `name.last`), the new
	 * value and `index`.
	 */
	onChange: (field: NameField, value: string, index?: number) => void;
}

/**
 * A pair of text inputs for a first and a last name.
 *
 * The inputs start from `user.name` and keep their own value from then on, so a parent that wants the value reads it
 * from `onChange`. Each input has a visible label ("First Name", "Last Name"), which is also its accessible name, so
 * a screen reader and a test can reach it by that label.
 *
 * Accessibility: both inputs have visible labels, which are their accessible names.
 *
 * @example
 * <NameInput user={{ name: { first: "" } }} index={0} onChange={(field, value) => save(field, value)} />
 */
export function NameInput(props: NameInputProps) {
	const { change, first, last } = useNameInput(props);

	return (
		<React.Fragment>
			<Field label="First Name">
				{(control) => (
					<Input
						{...control}
						onChange={(event) => change("name.first", event.currentTarget.value)}
						placeholder="Enter first name"
						value={first}
					/>
				)}
			</Field>

			<Field label="Last Name">
				{(control) => (
					<Input
						{...control}
						onChange={(event) => change("name.last", event.currentTarget.value)}
						placeholder="Enter last name"
						value={last}
					/>
				)}
			</Field>
		</React.Fragment>
	);
}
