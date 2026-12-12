import { YStack } from "tamagui";

import { ListingPage } from "../src/index.ts";

/** The development shell: the listing page inside a container. */
export function App() {
	return (
		<YStack margin={20}>
			<ListingPage />
		</YStack>
	);
}
