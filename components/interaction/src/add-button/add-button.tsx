import { IconCheck, IconPlus } from "@tabler/icons-react";
import { type SoundName, useSound } from "@theholocron/sounds-component";
import * as React from "react";
import { Button, type ButtonProps, Spinner, Theme } from "tamagui";

import { useAsyncAction } from "./use-async-action";

/**
 * The props of {@link AddButton}. Every other prop of Tamagui's `Button` is passed through to the button.
 */
export interface AddButtonProps extends Omit<ButtonProps, "children" | "icon" | "onClick"> {
	/** The label of the button. */
	children?: React.ReactNode;
	/** An icon shown before the label while idle, in place of the plus icon. */
	icon?: ButtonProps["icon"];
	/**
	 * The work to do when the button is clicked. The button shows a loading state until the returned promise settles.
	 * A resolved promise shows the success state; a rejected one calls {@link AddButtonProps.onError}.
	 */
	onClick: () => void | Promise<void>;
	/** Called with the error when `onClick` rejects. A value that is not an `Error` is wrapped in one. */
	onError?: (error: Error) => void;
	/**
	 * The sound to play when the button is clicked, a `button-sounds` name such as `"ps5-snappy"`. It plays only under a
	 * `SoundProvider` that is enabled; with none set, the button is silent.
	 */
	sound?: SoundName;
	/** How long in milliseconds the success state (a check mark) stays before the label returns. Defaults to `5000`. */
	timeout?: number;
}

/**
 * A button that runs an async action and reports its progress: a loading spinner while the action runs, a green check
 * mark for `timeout` milliseconds after it succeeds, and `onError` when it fails.
 *
 * @remarks
 * Accessibility: a native `<button>`, reachable with `Tab` and activated with `Enter` or `Space`. While the action
 * runs the button is disabled and carries `data-loading`, so it cannot be activated twice. The success check mark has
 * the accessible name "Added" and replaces the label for the duration of `timeout`.
 *
 * @example
 * ```tsx
 * <AddButton onClick={() => api.createItem()} onError={(error) => notify(error.message)} timeout={2000}>
 *   Add an item
 * </AddButton>
 * ```
 */
export function AddButton(props: AddButtonProps) {
	const { children, icon, onClick, onError, sound, timeout = 5000, ...rest } = props;
	const play = useSound(sound);
	const { isLoading, isSuccess, run } = useAsyncAction(onClick, onError, timeout);

	// A caller's icon is always shown; with none, the spinner while loading, then the plus icon until the action succeeds.
	let leading: ButtonProps["icon"] = icon;
	if (icon === undefined) {
		if (isLoading) {
			leading = <Spinner data-testid="add-button-spinner" size="small" />;
		} else if (!isSuccess) {
			leading = <IconPlus aria-hidden size={16} />;
		}
	}

	// The theme wraps the button in every state, so the button is not remounted (and does not lose focus) on success.
	return (
		<Theme name={isSuccess ? "success" : "primary"}>
			<Button
				data-loading={isLoading ? "true" : undefined}
				icon={leading}
				onClick={() => {
					play();
					void run();
				}}
				{...rest}
				disabled={isLoading || rest.disabled}
			>
				{isSuccess ? <IconCheck aria-label="Added" role="img" size={24} /> : children}
			</Button>
		</Theme>
	);
}
