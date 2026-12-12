import { IconChevronDown } from "@tabler/icons-react";
import * as React from "react";
import { Input, Text, YStack, type YStackProps } from "tamagui";

import { Field } from "../field";
import { CREATE_VALUE } from "./select.utils";
import { type SelectKey, useSelect } from "./use-select";

/**
 * The props of {@link Select}. The layout props of Tamagui's `YStack` (`width`, `marginTop`, ...) are applied to the
 * whole field.
 */
export interface SelectProps extends Omit<YStackProps, "children" | "onChange"> {
	/** Offer a "+ Create ..." option when the typed text matches no option; the new option joins the list. */
	canCreate?: boolean;
	/** The option that is selected when the component first renders; it does not have to be in `options`. */
	defaultValue?: string;
	/** Text under the label that explains the field. */
	description?: React.ReactNode;
	/** Disables the input; the list cannot open. */
	disabled?: boolean;
	/** An error message shown under the input; the input is marked invalid for assistive technology. */
	error?: React.ReactNode;
	/** The visible label above the input, which is also its accessible name. */
	label: string;
	/** Called with the chosen or created option, after the user picks one. */
	onChange?: (value: string) => void;
	/** The options to pick from. */
	options: string[];
	/** A hint shown while the input is empty. */
	placeholder?: string;
	/** Marks the field as required (an asterisk in the label and `aria-required`). */
	required?: boolean;
}

const KEYS = new Set<string>(["ArrowDown", "ArrowUp", "Enter", "Escape"]);

/**
 * A searchable single select: type to filter the options, press Enter or click to pick one, and, with `canCreate`, add
 * an option that is not in the list.
 *
 * It follows the ARIA combobox pattern: the input has the `combobox` role and keeps focus, the list is a `listbox` of
 * `option`s, and the arrow keys move through the options, Enter picks the highlighted one and Escape closes the list.
 *
 * Accessibility: `label` is the input's accessible name. Arrow keys move through the options (wrapping at the ends),
 * Enter picks and Escape closes. Leaving the input drops text that was not picked.
 *
 * @example
 * <Select label="Pets" options={["Dog", "Cat"]} canCreate onChange={(pet) => save(pet)} />
 */
export function Select(props: SelectProps) {
	const {
		options,
		canCreate = false,
		defaultValue,
		description,
		disabled,
		error,
		label,
		onChange,
		placeholder,
		required,
		...rest
	} = props;
	const listId = React.useId();
	const select = useSelect({ canCreate, defaultValue, onChange, options });
	const optionId = (index: number) => `${listId}-${index}`;

	return (
		<YStack {...rest}>
			<Field description={description} error={error} label={label} required={required}>
				{(control) => (
					<YStack position="relative">
						<Input
							{...control}
							aria-activedescendant={
								select.isOpen && select.highlighted >= 0 ? optionId(select.highlighted) : undefined
							}
							aria-autocomplete="list"
							aria-controls={select.isOpen ? listId : undefined}
							aria-expanded={select.isOpen}
							aria-haspopup="listbox"
							autoComplete="off"
							cursor={disabled ? "not-allowed" : undefined}
							disabled={disabled}
							onBlur={select.close}
							onChange={(event) => select.type(event.currentTarget.value)}
							onClick={select.open}
							onFocus={select.open}
							opacity={disabled ? 0.5 : undefined}
							onKeyDown={(event) => {
								if (KEYS.has(event.key) && select.press(event.key as SelectKey)) {
									event.preventDefault();
								}
							}}
							paddingRight={32}
							placeholder={placeholder}
							role="combobox"
							value={select.search}
						/>
						<YStack pointerEvents="none" position="absolute" right={8} top={10}>
							<IconChevronDown aria-hidden size={16} />
						</YStack>
						{select.isOpen && (
							<YStack
								backgroundColor="background"
								borderColor="borderColor"
								borderRadius="sm"
								borderWidth={1}
								id={listId}
								maxHeight={200}
								overflow="scroll"
								position="absolute"
								// Tamagui's `Role` type has no `listbox`.
								role={"listbox" as never}
								top="100%"
								width="100%"
								zIndex={10}
							>
								{select.entries.map((entry, index) => (
									<Text
										aria-selected={index === select.highlighted}
										backgroundColor={index === select.highlighted ? "backgroundPress" : undefined}
										cursor="pointer"
										id={optionId(index)}
										key={entry}
										onClick={() => select.submit(entry)}
										// Keeps focus in the input, so picking an option is not preceded by a blur that closes the list.
										onMouseDown={(event) => event.preventDefault()}
										paddingBlock={6}
										paddingInline={12}
										role="option"
									>
										{entry === CREATE_VALUE ? `+ Create ${select.search}` : entry}
									</Text>
								))}
							</YStack>
						)}
					</YStack>
				)}
			</Field>
		</YStack>
	);
}
