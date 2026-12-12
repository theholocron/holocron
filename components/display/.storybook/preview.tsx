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
		layout: "centered",
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		html: {
			prettier: {
				tabWidth: 4,
				useTabs: true,
			},
		},
		viewport: {
			viewports: INITIAL_VIEWPORTS,
			// defaultViewport: 'ipad',
		},
	},
	tags: ["autodocs"],
};

export default preview;
