import { type StorybookConfig } from "@storybook/react-vite";
import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";

const config: StorybookConfig = {
	addons: [
		"@storybook/addon-a11y",
		"@storybook/addon-coverage",
		"@storybook/addon-designs",
		"@storybook/addon-docs",
		"@storybook/addon-links",
		"@storybook/addon-themes",
		"@storybook/addon-vitest",
		"@chromatic-com/storybook",
	],
	docs: {
		defaultName: "Documentation",
	},
	framework: "@storybook/react-vite",
	stories: ["../src/**/*.mdx", "../src/**/*.story.@(js|jsx|mjs|ts|tsx)"],
	async viteFinal(config) {
		// Merge custom configuration into the default config
		const { mergeConfig } = await import("vite");

		return mergeConfig(config, {
			// Tamagui (the interaction components) reads `process.env`, which a browser does not have.
			define: tamaguiDefine,
			// Add dependencies to pre-optimization
			optimizeDeps: {
				include: ["react/jsx-dev-runtime", "react-dom/client"],
			},
		});
	},
};

export default config;
