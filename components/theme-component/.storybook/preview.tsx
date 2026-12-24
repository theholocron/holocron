import { type Preview } from "@storybook/react-vite";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { INITIAL_VIEWPORTS } from "storybook/viewport";

const preview: Preview = {
	decorators: [
		(Story) => (
			<Provider>
				<Story />
			</Provider>
		),
	],
	parameters: {
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		layout: "centered",
		viewport: {
			options: INITIAL_VIEWPORTS,
		},
	},
	tags: ["autodocs"],
};

export default preview;
