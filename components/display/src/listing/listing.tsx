import * as str from "@theholocron/string-utils";
import type { ComponentType } from "react";
import { Text, XStack, YStack } from "tamagui";

/** The props of {@link Listing}. */
export interface ListingProps<T> {
	/** The items to list; each one is spread as the props of `component`. */
	data: T[];
	/** The singular name of what is listed, pluralized beside the count ("1 rando", "2 randos"). */
	noun: string;
	/** The component that renders one item. */
	component: ComponentType<T>;
}

/**
 * A count of the items ("2 randos") above a list of them, each rendered by the component you give.
 *
 * Accessibility: the items are not marked up as a list; give the `component` a list item role when the count of items
 * matters to a screen reader.
 *
 * @typeParam T - The props of `component`, and so the shape of one item of `data`.
 *
 * @example
 * ```tsx
 * <Listing component={Rando} data={[{ name: "Eleanor Sanchez" }]} noun="rando" />;
 * ```
 */
export function Listing<T extends object>(props: ListingProps<T>) {
	const { data, noun, component: Component } = props;

	return (
		<YStack gap="md">
			<XStack gap={4} justifyContent="flex-end">
				<Text fontSize={12} fontWeight="900">
					{data.length}
				</Text>
				<Text fontSize={12}>{str.toPlural(data.length, noun)}</Text>
			</XStack>
			<YStack gap={24}>
				{data.map((item, index) => (
					<Component key={index} {...item} />
				))}
			</YStack>
		</YStack>
	);
}
