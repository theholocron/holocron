import * as React from "react";

import { NameInput } from "../name-input/index";
import { Select } from "../select/index";
import { toRelationshipField } from "./relationship.utils";
import { relationshipOptions } from "./relationships.data";

/**
 * The props of {@link Relationship}.
 */
export interface RelationshipProps {
	/** The starting values of the person: their first and last name and how they relate to the user. */
	fields: {
		/** The person's given name. */
		firstName: string;
		/** The person's family name. */
		lastName: string;
		/** How the person relates to the user. */
		relationship: string;
	};
	/** The position of this person in the form; handed back as the third argument of `onChange`. */
	index: number;
	/** The label above the relationship select. Defaults to `"Relationship"`. */
	label?: string;
	/**
	 * Called on every change with the name of the field that changed (`firstName`, `lastName` or `relationship`), its
	 * new value and `index`.
	 */
	onChange: (field: keyof RelationshipProps["fields"], value: string, index: number) => void;
	/** The relationships to choose from. Defaults to the labels of the built-in list (Parent, Sibling, Colleague, ...). */
	options?: string[];
	/** The hint in the empty relationship select. Defaults to `"e.g. father, mother, spouse"`. */
	placeholder?: string;
}

const defaultOptions = relationshipOptions.map((option) => option.label);

/**
 * One person in a form: how they relate to the user (a searchable select that also accepts a new relationship) and
 * their first and last name.
 *
 * The component keeps no form state of its own beyond what the two parts hold; read the values from `onChange`. Every
 * input has a visible label, so each is reachable by it from a screen reader.
 *
 * Accessibility: every input has a visible label, and the relationship list works from the keyboard.
 *
 * @example
 * <Relationship
 *   fields={{ firstName: "", lastName: "", relationship: "" }}
 *   index={0}
 *   onChange={(field, value, index) => update(index, field, value)}
 * />
 */
export function Relationship(props: RelationshipProps) {
	const {
		fields,
		index,
		label = "Relationship",
		onChange,
		options = defaultOptions,
		placeholder = "e.g. father, mother, spouse",
	} = props;

	return (
		<React.Fragment>
			<Select
				canCreate
				defaultValue={fields.relationship}
				label={label}
				onChange={(value) => onChange("relationship", value, index)}
				options={options}
				placeholder={placeholder}
			/>

			<NameInput
				index={index}
				onChange={(field, value) => onChange(toRelationshipField(field), value, index)}
				user={{ name: { first: fields.firstName, last: fields.lastName } }}
			/>
		</React.Fragment>
	);
}
