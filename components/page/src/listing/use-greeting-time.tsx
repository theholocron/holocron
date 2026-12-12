import { type TimeOfDay, TimeOfDayIcon, useGetTimeOfDay } from "@theholocron/display-component";
import { toTitleCase } from "@theholocron/string-utils";
import * as React from "react";

/**
 * The greeting's part of the day and its icon, both for the same moment.
 *
 * @param date - The moment; now when it is omitted.
 * @returns `timeOfDay` in title case and `Icon`, an icon component bound to the moment.
 */
export function useGreetingTime(date?: Date) {
	// Hold one date so that the title and the icon cannot disagree between renders.
	const when = React.useMemo(() => date ?? new Date(), [date]);
	const timeOfDay = toTitleCase(useGetTimeOfDay(when)) as TimeOfDay;
	const Icon = React.useMemo(
		() =>
			function GreetingTimeIcon(props: React.ComponentProps<typeof TimeOfDayIcon>) {
				return <TimeOfDayIcon {...props} date={when} />;
			},
		[when]
	);

	return { Icon, timeOfDay };
}
