import { IconMoon, type IconProps, IconSun, IconSunrise } from "@tabler/icons-react";

import { useGetTimeOfDay } from "./use-time-of-day";

export { useGetTimeOfDay } from "./use-time-of-day";

/** A way to name a part of the day for a greeting: `"Morning"`, `"Afternoon"`, `"Evening"` or the neutral `"Day"`. */
export type TimeOfDay = "Morning" | "Afternoon" | "Evening" | "Day";

/** The part of the day used when none is given: `"Day"`, as in "Good Day". */
export const TIME_OF_DAY_DEFAULT_TEXT = "Day";

/** The props of {@link TimeOfDayIcon}: every Tabler icon prop (`size`, `stroke`, `color`, ...) and the date to show. */
export interface TimeOfDayIconProps extends IconProps {
	/** The moment to show an icon for; the current time when it is omitted. */
	date?: Date;
}

/**
 * A Tabler icon for the part of the day: a sunrise in the morning, a sun in the afternoon and a moon in the evening.
 *
 * Accessibility: the icon is decorative (it is an SVG with no text); put the meaning in the text around it, or pass an
 * `aria-label` when it stands alone.
 *
 * @example
 * ```tsx
 * <TimeOfDayIcon date={new Date()} size={48} stroke={1} />
 * ```
 */
export function TimeOfDayIcon(props: TimeOfDayIconProps) {
	const { date, ...rest } = props;
	const timeOfDay = useGetTimeOfDay(date);

	if (timeOfDay === "morning") {
		return <IconSunrise {...rest} />;
	}

	if (timeOfDay === "afternoon") {
		return <IconSun {...rest} />;
	}

	return <IconMoon {...rest} />;
}
