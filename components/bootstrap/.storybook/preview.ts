import { type Preview } from "@storybook/nextjs-vite";
import { initialize, mswLoader } from "msw-storybook-addon";
import { INITIAL_VIEWPORTS } from "storybook/viewport";

import { handlers as authHandlers } from "../page/inbox/auth/handlers";
import { handlers as taskHandlers } from "../page/inbox/tasks/handlers";
import { withTamagui } from "./decorators";

// Initialize MSW
initialize({ onUnhandledRequest: "bypass" });

const preview: Preview = {
	decorators: [withTamagui],
	// layout: "centered",
	loaders: [mswLoader],
	parameters: {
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
		msw: { handlers: { auth: authHandlers, tasks: taskHandlers } },
		nextjs: { appDirectory: true },
		test: {
			// This is needed until Next will update to the React 19 beta: https://github.com/vercel/next.js/pull/65058
			// In the React 19 beta ErrorBoundary errors (such as redirect) are only logged, and not thrown.
			dangerouslyIgnoreUnhandledErrors: true,
		},
		viewport: {
			viewports: INITIAL_VIEWPORTS,
			// defaultViewport: 'ipad',
		},
	},
	tags: ["autodocs"],
};

export default preview;
