import { type StorybookConfig } from "@storybook/nextjs-vite";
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
	// The stories assert the environment, so it is set here and not left to how the build is started. The Next
	// plugin inlines `NEXT_PUBLIC_*` from the package's `.env` (`production`) in a static build, over a variable in
	// the shell and over `define` in the user config; a plugin that runs last has the final say.
	viteFinal: async (config) => {
		const { mergeConfig } = await import("vite");
		return mergeConfig(config, {
			plugins: [
				{
					name: "storybook-environment",
					enforce: "post",
					config: () => ({
						define: {
							"process.env.NEXT_PUBLIC_ENVIRONMENT": JSON.stringify("development"),
							// Tamagui reads `process.env`, which a browser does not have.
							...tamaguiDefine,
						},
					}),
				},
			],
		});
	},
	features: {
		experimentalRSC: true,
	},
	framework: "@storybook/nextjs-vite",
	staticDirs: ["../public"],
	stories: ["../src/**/*.mdx", "../src/**/*.story.@(js|jsx|mjs|ts|tsx)", "../page/**/*.story.@(js|jsx|mjs|ts|tsx)"],
};

export default config;
