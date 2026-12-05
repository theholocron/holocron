import { checkA11y, injectAxe } from "axe-playwright";
import { type Page } from "playwright";
import { expect } from "vitest";

export default {
	async preVisit(page: Page): Promise<void> {
		await injectAxe(page);
	},
	async postVisit(page: Page): Promise<void> {
		await checkA11y(page, "#storybook-root", {
			detailedReport: true,
			detailedReportOptions: {
				html: true,
			},
		});

		// snapshot testing
		// the #storybook-root element wraps the story.
		const elementHandler = await page.$("#storybook-root");
		if (!elementHandler) {
			throw new Error("The #storybook-root element was not found.");
		}
		const innerHTML = await elementHandler.innerHTML();
		expect(innerHTML).toMatchSnapshot();
	},
};
