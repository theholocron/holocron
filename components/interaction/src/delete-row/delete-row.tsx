import { IconTrash } from "@tabler/icons-react";
import { type SoundName, useSound } from "@theholocron/sounds-component";
import * as React from "react";
import { Button, XStack, type XStackProps } from "tamagui";

/**
 * The props of {@link DeleteRow}. Every layout prop of Tamagui's `XStack` (`alignItems`, `gap`, `flexWrap`,
 * `marginTop`, ...) is accepted and applied to the row.
 */
export interface DeleteRowProps extends Omit<XStackProps, "children" | "id"> {
	/** The content of the row. The remove button is placed after it. */
	children: React.ReactNode;
	/** The size in pixels of the trash icon. Defaults to the icon's own size (24). */
	iconSize?: number;
	/** The identifier handed back to {@link DeleteRowProps.onRemove} when the button is activated. */
	id: number;
	/** The accessible name of the remove button, read by assistive technology. Defaults to `"Remove"`. */
	label?: string;
	/**
	 * The sound to play when the remove button is clicked, a `button-sounds` name such as `"sd-clicky"`. It plays only
	 * under a `SoundProvider` that is enabled; with none set, the button is silent.
	 */
	sound?: SoundName;
	/** Called with {@link DeleteRowProps.id} when the remove button is clicked or activated with the keyboard. */
	onRemove: (id: number) => void;
}

/**
 * A row of content followed by an icon button that removes it. The component holds no state: the parent owns the list
 * and drops the row in `onRemove`.
 *
 * @remarks
 * Accessibility: the button is a native `<button>`, so it is reachable with `Tab` and activated with `Enter` or `Space`.
 * Its accessible name is `label`; the trash icon is decorative. Change `label` to say what is removed
 * (for example `"Remove row 2"`) when several rows are on the page.
 *
 * @example
 * ```tsx
 * <DeleteRow id={row.id} label={`Remove ${row.name}`} onRemove={(id) => setRows(rows.filter((r) => r.id !== id))}>
 *   {row.name}
 * </DeleteRow>
 * ```
 */
export function DeleteRow(props: DeleteRowProps) {
	const { children, iconSize, id, label = "Remove", onRemove, sound, ...rest } = props;
	const play = useSound(sound);

	return (
		<XStack {...rest}>
			{children}
			<Button
				aria-label={label}
				circular
				icon={<IconTrash aria-hidden size={iconSize} />}
				onClick={() => {
					play();
					onRemove(id);
				}}
				theme="dangerText"
				variant="quiet"
			/>
		</XStack>
	);
}
