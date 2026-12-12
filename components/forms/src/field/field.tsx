import * as React from "react";
import { Label, Text, Theme, YStack } from "tamagui";

/** What {@link Field} hands the control it wraps, to wire it to the label, the description and the error. */
export interface FieldControlProps {
	/** Tells assistive technology which messages describe the control. */
	"aria-describedby"?: string;
	/** `true` when there is an error. */
	"aria-invalid"?: boolean;
	/** The id the label points at. */
	id: string;
	/** Whether the control is required. */
	required?: boolean;
}

/** The props of {@link Field}. */
export interface FieldProps {
	/** Renders the control (an input) from the props that wire it to the field. */
	children: (control: FieldControlProps) => React.ReactNode;
	/** Text under the label that explains the field. */
	description?: React.ReactNode;
	/** An error message under the control. */
	error?: React.ReactNode;
	/** The visible label, which is also the control's accessible name. */
	label: React.ReactNode;
	/** Marks the field as required (an asterisk in the label). */
	required?: boolean;
}

/**
 * A label, an optional description, a control and an optional error, wired together for assistive technology. It is the
 * one place `forms` lays a field out.
 *
 * @example
 * ```tsx
 * <Field label="Name">{(control) => <Input {...control} />}</Field>
 * ```
 */
export function Field(props: FieldProps) {
	const { children, description, error, label, required } = props;
	const id = React.useId();
	const describedBy = [description ? `${id}-description` : undefined, error ? `${id}-error` : undefined]
		.filter(Boolean)
		.join(" ");

	return (
		<YStack gap={4}>
			<Label htmlFor={id}>
				{label}
				{required && <span aria-hidden> *</span>}
			</Label>
			{description && (
				<Text fontSize={12} id={`${id}-description`} opacity={0.7}>
					{description}
				</Text>
			)}
			{children({
				"aria-describedby": describedBy || undefined,
				"aria-invalid": error ? true : undefined,
				id,
				required,
			})}
			{error && (
				<Theme name="dangerText">
					<Text fontSize={12} id={`${id}-error`}>
						{error}
					</Text>
				</Theme>
			)}
		</YStack>
	);
}
