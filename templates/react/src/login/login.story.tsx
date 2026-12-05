import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { Login } from "./login";

const meta = {
	component: Login,
	title: "Login",
	args: { onLogIn: fn() },
} satisfies Meta<typeof Login>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
	play: async ({ args, canvas, userEvent }) => {
		// Each field is reachable by its label
		await userEvent.type(canvas.getByLabelText("Email address"), "alice@example.com");
		await userEvent.type(canvas.getByLabelText("Password"), "secret");
		await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));

		await expect(args.onLogIn).toHaveBeenCalledWith({ username: "alice@example.com", password: "secret" });
	},
} satisfies Story;
