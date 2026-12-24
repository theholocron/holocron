import type { SvgProps } from "react-native-svg";

/** The props of one icon's own React Native component, as `makeIcon` returns it. */
export interface NativeIconProps extends Omit<SvgProps, "children" | "height" | "ref" | "title" | "width"> {
	/**
	 * The colour of the icon: any React Native colour (`"#c00"`, `"red"`, a `PlatformColor`). Defaults to the colour
	 * `react-native-svg` gives an `<Svg>`, which is black: React Native has no inherited text colour, so pass the colour of
	 * the text around the icon yourself.
	 */
	color?: SvgProps["color"];
	/** The width and height: a number is density-independent pixels. Defaults to `24`. */
	size?: number | string;
	/**
	 * A name for the icon, read out by VoiceOver and TalkBack. Set it when the icon carries meaning on its own; the
	 * same as `accessibilityLabel`, which wins when both are set. Without either, the icon is hidden from assistive
	 * technology.
	 */
	title?: string;
}
