/** The props of {@link SpriteSheet}. */
export interface SpriteSheetProps {
	/** A set's sprite: the `sprite` export of the set's entry (`@theholocron/symbolset-icons/standard`). */
	sprite: string;
}

/**
 * Puts a set's `<symbol>` elements in the page, once, so every `<Icon>` of that set can point at one with `<use>`. Render it
 * near the root of the application. It draws nothing itself, and its markup is the same on the server and the client.
 *
 * Accessibility: the sheet is `aria-hidden` and takes no space.
 *
 * @example
 * ```tsx
 * import { sprite } from "@theholocron/symbolset-icons/standard";
 *
 * <SpriteSheet sprite={sprite} />;
 * ```
 */
export function SpriteSheet(props: SpriteSheetProps) {
	const { sprite } = props;

	return (
		<svg
			aria-hidden="true"
			// The sprite is generated markup, never user input.
			dangerouslySetInnerHTML={{ __html: sprite }}
			focusable="false"
			height="0"
			style={{ position: "absolute" }}
			width="0"
			xmlns="http://www.w3.org/2000/svg"
		/>
	);
}
