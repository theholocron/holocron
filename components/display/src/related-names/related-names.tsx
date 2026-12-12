import { type IconProps, IconUsers } from "@tabler/icons-react";
import { Button, Text, XStack } from "tamagui";

import type { RelatedNamesUser } from "./related-names.utils";
import { useRelatedNames } from "./use-related-names";

export type { DisplayNames, RelatedNamesUser } from "./related-names.utils";
export { useDisplayNames } from "./use-related-names";

/** The props of {@link RelatedNames}. */
export interface RelatedNamesProps {
	/** The people to show. */
	users: RelatedNamesUser[];
	/** Props for the leading icon (`size`, `color`, ...). */
	icon?: IconProps;
}

/**
 * A line of related people's names (the first two), with a button to show everyone when there are more.
 *
 * Accessibility: the toggle is a real `<button>` and its text says what it does ("and 2 more", "Show less").
 *
 * @example
 * ```tsx
 * <RelatedNames users={[{ name: { first: "Alice", last: "Smith" } }, { name: { first: "Bob", last: "Smith" } }]} />;
 * ```
 */
export function RelatedNames(props: RelatedNamesProps) {
	const { icon, users } = props;
	const { text, toggle, toggleLabel } = useRelatedNames(users);

	return (
		<XStack alignItems="center" gap={5}>
			<IconUsers size={16} {...icon} />
			<Text fontSize={12}>{text}</Text>
			{toggleLabel && (
				<Button fontSize={12} onClick={toggle} paddingInline={0} size="xs" theme="primaryText" variant="quiet">
					{toggleLabel}
				</Button>
			)}
		</XStack>
	);
}
