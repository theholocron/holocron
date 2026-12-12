import { IconSun } from "@tabler/icons-react";
import { H2, YStack } from "tamagui";

import { Greeting, Listing, Rando } from "../src";

/** The page `pnpm dev` serves: the display components next to each other. */
export function App() {
	return (
		<YStack margin={20}>
			<YStack gap="xl">
				<H2>Display</H2>
				<Greeting icon={IconSun} when="Afternoon" who="John Doe" />
				<Listing
					component={Rando}
					data={[
						{
							location: "1111 Sunset Blvd.",
							name: "Eleanor Sanchez",
							relatedNames: [
								{ name: { first: "Alice", last: "Smith" } },
								{ name: { first: "Bob", last: "Smith" } },
								{ name: { first: "Charlie", last: "Smith" } },
							],
						},
						{ location: "2222 Sunrise Ave.", name: "Baz Quux" },
					]}
					noun="rando"
				/>
			</YStack>
		</YStack>
	);
}
