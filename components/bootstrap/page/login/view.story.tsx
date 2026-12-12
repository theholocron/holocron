import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { konami } from "@theholocron/misc-utils";
import { expect, fn, spyOn } from "storybook/test";

import { mockConf } from "../../src/configuration/configuration.mock";
import { Bootstrap } from "../../src/index";
import { Loader } from "../../src/loading/loading.mock";
import { Login } from "./form";

const meta = {
	args: {
		onLogIn: fn(),
	},
	beforeEach: () => {
		window.sessionStorage.clear();
		spyOn(navigator.permissions, "query").mockResolvedValue({ state: "granted" } as PermissionStatus);
		spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation((success) =>
			success({
				coords: { accuracy: 10, latitude: 51.5, longitude: -0.12 },
				timestamp: Date.now(),
			} as unknown as GeolocationPosition)
		);
	},
	component: Login,
	decorators: [
		(Story) => (
			<Bootstrap conf={mockConf} loader={Loader}>
				<Story />
			</Bootstrap>
		),
	],
	title: "Login",
} satisfies Meta<typeof Login>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The sign-in form, and the user's location once it is known. */
export const Default = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("Sign in to your account")).toBeInTheDocument();
		await expect(await canvas.findByText(/Current location: 51.5, -0.12/)).toBeInTheDocument();
		await expect(canvas.queryByAltText("the konami code")).not.toBeInTheDocument();
	},
} satisfies Story;

/** Passes the credentials on. */
export const SignsIn = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.type(await canvas.findByLabelText(/Email address/), "alice.carr@test.com");
		await userEvent.type(canvas.getByLabelText(/Password/), "a-password");
		await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));

		await expect(args.onLogIn).toHaveBeenCalledWith({ username: "alice.carr@test.com", password: "a-password" });
	},
} satisfies Story;

/** Slides a picture across the page when the Konami code is entered. */
export const KonamiCode = {
	play: async ({ canvas, userEvent }) => {
		await canvas.findByText("Sign in to your account");

		for (const key of konami.CODE) {
			await userEvent.keyboard(`[${key}]`);
		}

		await expect(await canvas.findByAltText("the konami code")).toBeInTheDocument();
	},
} satisfies Story;
