import type { Icon } from "@tabler/icons-react";
import { H1, Text, XStack, YStack } from "tamagui";

import { TIME_OF_DAY_DEFAULT_TEXT, type TimeOfDay } from "../time-of-day";
import { formatGreeting } from "./greeting.utils";

/** The props of {@link Greeting}. */
export interface GreetingProps {
	/** A Tabler icon component shown at the end of the greeting, to represent the time of day. */
	icon?: Icon;
	/** The greeting word, shown in title case. Defaults to `"Good"`. */
	what?: string;
	/** The part of the day being greeted, shown in title case. Defaults to {@link TIME_OF_DAY_DEFAULT_TEXT}. */
	when?: TimeOfDay;
	/** The name of the person to greet, shown as a heading and cut to one line. */
	who: string;
}

/** The `data-testid` of the {@link Greeting} root, for tests that look for it. */
export const GREETING_TEST_ID = "greeting";
const ICON_SIZE = 48;

/**
 * A personalized greeting ("Good Evening" over the person's name) with an optional icon for the time of day.
 *
 * Accessibility: the name is a heading (`<h1>` by default), so place the component where that level fits the page.
 * The icon is an SVG with no text, so it adds nothing to the accessible name.
 *
 * @example
 * ```tsx
 * import { IconSun } from "@tabler/icons-react";
 *
 * <Greeting icon={IconSun} what="have a great" when="Morning" who="John" />;
 * ```
 *
 * @example
 * ```tsx
 * <Greeting when="Evening" who="Jane" />;
 * ```
 */
export function Greeting(props: GreetingProps) {
	const { icon: Icon, what = "Good", when = TIME_OF_DAY_DEFAULT_TEXT, who } = props;

	return (
		<XStack alignItems="center" data-testid={GREETING_TEST_ID} justifyContent="space-between">
			<YStack flex={1} maxWidth={`calc(100% - ${ICON_SIZE}px)`}>
				<Text fontSize={20}>{formatGreeting(what, when)}</Text>
				<H1 numberOfLines={1}>{who}</H1>
			</YStack>
			{Icon && <Icon size={ICON_SIZE} stroke={1} />}
		</XStack>
	);
}
