import * as React from "react";
import { H2, Text, YStack } from "tamagui";

import { Relationship, type RelationshipProps } from "../src";

type Fields = RelationshipProps["fields"];

/** The page `pnpm dev` serves: one relationship and the values it reports. */
export function App() {
	const [fields, setFields] = React.useState<Fields>({ firstName: "", lastName: "", relationship: "" });

	return (
		<YStack margin={20}>
			<YStack gap="md">
				<H2>Forms</H2>
				<Relationship
					fields={fields}
					index={0}
					onChange={(field, value) => setFields((current) => ({ ...current, [field]: value }))}
				/>
				<Text data-testid="values">{JSON.stringify(fields)}</Text>
			</YStack>
		</YStack>
	);
}
