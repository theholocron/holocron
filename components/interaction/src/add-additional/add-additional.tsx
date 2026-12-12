import * as React from "react";
import { YStack, type YStackProps } from "tamagui";

import { AddRow } from "../add-row";
import { DeleteRow } from "../delete-row";
import { useRows } from "./use-rows";

/** The props of {@link AddAdditional}. Every prop of Tamagui's `YStack` except `alignItems` is passed to the stack. */
export interface AddAdditionalProps extends Omit<YStackProps, "alignItems" | "children"> {
	/** How the content of each row lines up across the row (`align-items`). Defaults to `"flex-end"`. */
	alignItems?: "baseline" | "center" | "flex-end" | "flex-start" | "stretch";
	/**
	 * Renders the content of one row from its unique id. Ids are numbers that start at `0` and are never reused, so use
	 * them as the key for the row's own state.
	 */
	children: (id: number) => React.ReactNode;
	/**
	 * When given, the stack gets it as its test id and each row's wrapper gets `<test id>-delete-<id>`, so a test can
	 * find a row's remove button.
	 */
	"data-testid"?: string;
}

/**
 * A list of rows the user can grow and shrink: it starts with one row, an "Add" button appends another and each row
 * has a remove button. The content of a row is yours, given by the `children` render function.
 *
 * @remarks
 * Accessibility: the add and remove controls are native buttons, reachable with `Tab` and activated with `Enter` or
 * `Space`. Every remove button is named "Remove", so give the row's own fields labels that say which row they belong to.
 * Removing the last row leaves an empty list with the add button, which is still usable. Row state is kept per id by
 * React, so a row keeps what the user typed when another row is removed.
 *
 * @example
 * ```tsx
 * <AddAdditional>
 *   {(id) => <Input aria-label={`Email ${id + 1}`} flex={1} name={`email-${id}`} />}
 * </AddAdditional>
 * ```
 */
export function AddAdditional(props: AddAdditionalProps) {
	const { alignItems = "flex-end", children, "data-testid": testId, ...rest } = props;
	const { add, ids, remove } = useRows();

	return (
		<YStack data-testid={testId} gap="sm" {...rest}>
			{ids.map((id) => (
				<DeleteRow
					alignItems={alignItems}
					data-testid={testId === undefined ? undefined : `${testId}-delete-${id}`}
					flexWrap="nowrap"
					gap="md"
					id={id}
					key={id}
					onRemove={remove}
				>
					{children(id)}
				</DeleteRow>
			))}
			<AddRow marginTop="sm" onClick={add} width="100%" />
		</YStack>
	);
}
