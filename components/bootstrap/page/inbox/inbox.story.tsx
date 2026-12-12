import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { http, HttpResponse } from "msw";
import { expect, spyOn, waitFor } from "storybook/test";

import { InboxPage } from "./inbox";
import { mockTasks } from "./tasks/task-list.mock";

const meta = {
	beforeEach: () => {
		window.sessionStorage.clear();
		spyOn(navigator.permissions, "query").mockResolvedValue({ state: "denied" } as PermissionStatus);
		spyOn(console, "warn").mockImplementation(() => {});
	},
	component: InboxPage,
	parameters: {
		msw: {
			handlers: [http.get("/tasks", () => HttpResponse.json({ tasks: mockTasks }))],
		},
	},
	title: "InboxPage",
} satisfies Meta<typeof InboxPage>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A visitor who is not signed in is sent to the login page. */
export const SignedOut = {
	play: async () => {
		await waitFor(() => expect(getRouter().push).toHaveBeenCalledWith("/login"));
	},
} satisfies Story;
