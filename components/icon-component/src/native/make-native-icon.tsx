import { CANVAS } from "@theholocron/symbolset-icons";
import type { JSX } from "react";
import Svg, { Path } from "react-native-svg";

import type { NativeIconProps } from "./native-icon.type";
import { DEFAULT_SIZE, nativeIconAccessibility } from "./native-icon.utils";

/** One icon's own React Native component, as `makeIcon` returns it. */
export type NativeIconComponent = {
	(props: NativeIconProps): JSX.Element;
	/** The name the dev tools show: `Icon(<icon name>)`. */
	displayName: string;
};

/**
 * The React Native twin of the main entry's `makeIcon`: makes the component of one icon, which draws its outline with
 * `react-native-svg` (`<Svg><Path d /></Svg>`) in the same 2048 square. Needs `react-native-svg` in the app.
 *
 * Accessibility: the icon is hidden from VoiceOver and TalkBack unless `title` or `accessibilityLabel` names it.
 *
 * @param name - The icon's name, for the component's display name.
 * @param d - The outline, in the 2048 square.
 *
 * @example
 * ```tsx
 * const CheckIcon = makeIcon("check", Check);
 * <CheckIcon color="#0a7" size={32} title="Saved" />;
 * ```
 */
export function makeIcon(name: string, d: string): NativeIconComponent {
	const component = (props: NativeIconProps) => {
		const { accessibilityLabel, size = DEFAULT_SIZE, title, ...rest } = props;

		return (
			<Svg
				fill="currentColor"
				height={size}
				viewBox={`0 0 ${CANVAS} ${CANVAS}`}
				width={size}
				{...nativeIconAccessibility(title, accessibilityLabel)}
				{...rest}
			>
				<Path d={d} />
			</Svg>
		);
	};

	component.displayName = `Icon(${name})`;

	return component;
}
