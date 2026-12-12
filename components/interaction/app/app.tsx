import { H2, YStack } from "tamagui";

import { AddAdditional } from "../src/";

export function App() {
	return (
		<YStack margin={20}>
			<H2>Interactions</H2>
			<AddAdditional>
				{(id) => (
					<div data-testid={`row-${id}`} style={{ flex: 1 }}>
						Row {id}
					</div>
				)}
			</AddAdditional>
		</YStack>
	);
}
