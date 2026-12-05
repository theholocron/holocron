import { type Decorator } from "@storybook/nextjs-vite";

export const PageDecorator: Decorator = (Story) => (
	<div className="page lists-show">
		<Story />
	</div>
);
