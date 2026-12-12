import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { http, HttpResponse } from "msw";
import { expect, spyOn, waitFor } from "storybook/test";

import { LoginPage } from "./login";

const meta = {
	beforeEach: () => {
		window.sessionStorage.clear();
		spyOn(navigator.permissions, "query").mockResolvedValue({ state: "denied" } as PermissionStatus);
		spyOn(console, "warn").mockImplementation(() => {});
	},
	component: LoginPage,
	parameters: {
		msw: {
			handlers: [
				http.post("/authenticate", () =>
					HttpResponse.json({ user: { id: "1", name: "Alice Carr", token: "a-token" } }, { status: 201 })
				),
			],
		},
	},
	title: "LoginPage",
} satisfies Meta<typeof LoginPage>;
export default meta;

type Story = StoryObj<typeof meta>;

type SignInContext = Pick<Parameters<NonNullable<Story["play"]>>[0], "canvas" | "userEvent">;

const signIn = async ({ canvas, userEvent }: SignInContext) => {
	await userEvent.type(await canvas.findByLabelText(/Email address/), "alice.carr@test.com");
	await userEvent.type(canvas.getByLabelText(/Password/), "a-password");
	await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));
};

/** Signing in takes the user to the inbox. */
export const Default = {
	play: async (context) => {
		await signIn(context);

		await waitFor(() => expect(getRouter().push).toHaveBeenCalledWith("/inbox"));
	},
} satisfies Story;

/** Stays on the page, and logs, when the sign-in is refused. */
export const SignInFails = {
	beforeEach: () => {
		spyOn(console, "error").mockImplementation(() => {});
	},
	parameters: {
		msw: {
			handlers: [http.post("/authenticate", () => new HttpResponse(null, { status: 401 }))],
		},
	},
	play: async (context) => {
		await signIn(context);

		await waitFor(() => expect(console.error).toHaveBeenCalled());
		await expect(getRouter().push).not.toHaveBeenCalled();
	},
} satisfies Story;
