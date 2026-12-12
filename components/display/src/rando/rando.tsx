import { IconChevronRight } from "@tabler/icons-react";
import type { ElementType } from "react";
import { Text, XStack, YStack } from "tamagui";

import { Pet, type PetProps } from "../pet";
import { RelatedNames, type RelatedNamesUser } from "../related-names";
import { getInitials } from "./rando.utils";

/** The props of {@link Rando}. */
export interface RandoProps {
	/** What the row is rendered as, such as a router's `Link`; a plain anchor when it is omitted. */
	component?: ElementType;
	/** Where the person is, shown above the name. */
	location?: string;
	/** The person's name, also the source of the avatar's initials. */
	name: string;
	/** The person's pet, shown under the related names. Nothing is shown when it is omitted. */
	pet?: Pick<PetProps, "name" | "type">;
	/** People related to this one, shown below the name. */
	relatedNames?: RelatedNamesUser[];
}

/**
 * A row for one person: avatar with initials, location, name, related people, pet and a chevron, all inside a link.
 *
 * Accessibility: the whole row is one anchor, so its accessible name is all the text it holds. Pass a `component` that
 * supplies the destination (a router's `Link`), or the anchor has no `href` and cannot be focused or followed. The
 * chevron is an SVG with no text.
 *
 * @example
 * ```tsx
 * <Rando component={Link} name="Eleanor Sanchez" location="1111 Sunset Blvd." />;
 * ```
 */
export function Rando(props: RandoProps) {
	const { component: Component, name, location, pet, relatedNames } = props;

	// The row is cloned from this element with the row's props: a tag name is rendered as that element, and a component
	// (a router's `Link`) gets the props.
	const Row = Component ?? "a";

	return (
		<XStack alignItems="flex-start" gap="md" render={<Row />} textDecorationLine="none">
			<YStack
				alignItems="center"
				backgroundColor="backgroundPress"
				borderRadius="sm"
				height={56}
				justifyContent="center"
				width={56}
			>
				<Text fontSize={18} fontWeight="600">
					{getInitials(name)}
				</Text>
			</YStack>
			<YStack gap={5}>
				{location && <Text fontSize={12}>{location}</Text>}
				<Text fontSize={18}>{name}</Text>
				{relatedNames && <RelatedNames users={relatedNames} />}
				{pet && <Pet {...pet} />}
			</YStack>
			<XStack alignSelf="center" flex={1} justifyContent="flex-end">
				<IconChevronRight size="1.5rem" stroke={1.5} />
			</XStack>
		</XStack>
	);
}
