import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { LoginForm } from "./form";

const meta = {
	args: {
		onSubmit: fn(),
	},
	component: LoginForm,
	title: "LoginForm",
} satisfies Meta<typeof LoginForm>;
export default meta;

type Story = StoryObj<typeof meta>;

/** An empty form. */
export const Default = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByLabelText(/Email address/)).toBeRequired();
		await expect(canvas.getByLabelText(/Password/)).toBeRequired();
		await expect(canvas.getByRole("button", { name: "Sign in" })).toBeEnabled();
	},
} satisfies Story;

/** Submits the email address as the username, with the password. */
export const Submitted = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.type(await canvas.findByLabelText(/Email address/), "alice.carr@test.com");
		await userEvent.type(canvas.getByLabelText(/Password/), "a-password");
		await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));

		await expect(args.onSubmit).toHaveBeenCalledWith({ username: "alice.carr@test.com", password: "a-password" });
	},
} satisfies Story;

/** Does not submit until both fields are filled in. */
export const MissingPassword = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.type(await canvas.findByLabelText(/Email address/), "alice.carr@test.com");
		await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));

		await expect(args.onSubmit).not.toHaveBeenCalled();
	},
} satisfies Story;
