import type { NameField } from "../name-input/index";
import type { RelationshipProps } from "./relationship";

const nameFields = { "name.first": "firstName", "name.last": "lastName" } as const satisfies Record<
	NameField,
	keyof RelationshipProps["fields"]
>;

/**
 * The relationship field that a `NameInput` field belongs to.
 *
 * @param field - The dotted path `NameInput` reports.
 * @returns `firstName` or `lastName`.
 */
export function toRelationshipField(field: NameField): keyof RelationshipProps["fields"] {
	return nameFields[field];
}
