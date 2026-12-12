import { type Decorator } from "@storybook/nextjs-vite";
import { Provider } from "@theholocron/holocron-adapter-tamagui";

/** Wraps a story in the Tamagui provider the page components render under. */
export const withTamagui: Decorator = (Story) => (
	<Provider>
		<Story />
	</Provider>
);
