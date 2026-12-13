import { IconPlus } from "@tabler/icons-react";
import { type SoundName, useSound } from "@theholocron/sounds-component";
import * as React from "react";
import { Button, type ButtonProps } from "tamagui";

/**
 * The props of {@link AddRow}. Every prop of Tamagui's `Button` is accepted, as is `onClick`, `type` and the rest of
 * what the button takes.
 */
export interface AddRowProps extends Omit<ButtonProps, "children" | "variant"> {
	/** The label of the button. Defaults to `"Add"`. */
	children?: React.ReactNode;
	/**
	 * The sound to play when the button is clicked, a `button-sounds` name such as `"ps5-snappy"`. It plays only under a
	 * `SoundProvider` that is enabled; with none set, the button is silent.
	 */
	sound?: SoundName;
	/** The Tamagui button variant, `"outlined"` or `"quiet"`. Defaults to `"outlined"`. */
	variant?: ButtonProps["variant"];
}

/**
 * A button with a plus icon that asks the parent to add a row. It holds no state and adds nothing itself: pass an
 * `onClick` that updates your list.
 *
 * @remarks
 * Accessibility: a native `<button>`, reachable with `Tab` and activated with `Enter` or `Space`. Its accessible name
 * is its text (`children`); the plus icon is decorative. `disabled` removes it from the tab order.
 *
 * @example
 * ```tsx
 * <AddRow onClick={() => setRows([...rows, nextRow()])}>Add a contact</AddRow>
 * ```
 */
export function AddRow(props: AddRowProps) {
	const { children = "Add", onClick, sound, variant = "outlined", ...rest } = props;
	const play = useSound(sound);

	return (
		<Button
			icon={<IconPlus aria-hidden size={16} />}
			{...rest}
			onClick={(event) => {
				play();
				onClick?.(event);
			}}
			variant={variant}
		>
			{children}
		</Button>
	);
}
