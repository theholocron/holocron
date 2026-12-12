import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, spyOn, waitFor } from "storybook/test";

import * as MockConfiguration from "../configuration/configuration.mock";
import { HookError } from "../hook-error.mock";
import Storage from "../storage/index";
import Location, { useLocation } from "./index";
import { Remount, TestComponent } from "./location.mock";

const coords = { accuracy: 10, latitude: 51.5, longitude: -0.12 };

const meta = {
	beforeEach: () => {
		window.sessionStorage.clear();
	},
	component: Location.Provider,
	decorators: [
		(Story) => (
			<Storage.Provider conf={MockConfiguration.mockConf.application}>
				<Story />
			</Storage.Provider>
		),
	],
	render: () => (
		<Location.Provider>
			<TestComponent />
		</Location.Provider>
	),
	title: "Location",
} satisfies Meta<typeof Location.Provider>;
export default meta;

type Story = StoryObj<typeof meta>;

const grantPermission = () => {
	spyOn(navigator.permissions, "query").mockResolvedValue({ state: "granted" } as PermissionStatus);
};

// How far the clock has moved, so a story can let the cache grow old.
let elapsed = 0;

// Moves the clock by `elapsed`. It is replaced by hand: a spy on `Date.now` calls itself through the mock's own timing.
const startClock = () => {
	elapsed = 0;
	const original = Date.now;
	Date.now = () => original() + elapsed;

	return () => {
		Date.now = original;
	};
};

/** Shows the position the browser reports. */
export const Default = {
	beforeEach: () => {
		grantPermission();
		spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation((success) =>
			success({ coords, timestamp: Date.now() } as unknown as GeolocationPosition)
		);
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByTestId("location")).toHaveTextContent("Latitude: 51.5");
		await expect(canvas.getByTestId("location")).toHaveTextContent("Longitude: -0.12");
		await expect(canvas.getByTestId("location")).toHaveTextContent("Accuracy: 10 meters");
	},
} satisfies Story;

/** Shows a loading state until the position is known. */
export const Loading = {
	beforeEach: () => {
		grantPermission();
		spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation(() => {});
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByTestId("loading")).toBeInTheDocument();
	},
} satisfies Story;

/** Shows no position when the user denied permission. */
export const PermissionDenied = {
	beforeEach: () => {
		spyOn(navigator.permissions, "query").mockResolvedValue({ state: "denied" } as PermissionStatus);
		spyOn(console, "warn").mockImplementation(() => {});
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByTestId("no-location")).toBeInTheDocument();
	},
} satisfies Story;

/** Uses a position cached in the last 15 minutes, without asking the browser again. */
export const CachedLocation = {
	beforeEach: () => {
		grantPermission();
		spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation((success) =>
			success({ coords, timestamp: Date.now() } as unknown as GeolocationPosition)
		);

		return startClock();
	},
	render: () => <Remount />,
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByTestId("location")).toHaveTextContent("Latitude: 51.5");

		elapsed = 60 * 1000;
		await userEvent.click(canvas.getByRole("button", { name: "Remount" }));

		await expect(await canvas.findByTestId("location")).toHaveTextContent("Latitude: 51.5");
		await expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
	},
} satisfies Story;

/** Asks the browser again when the cached position is older than 15 minutes. */
export const ExpiredCache = {
	beforeEach: CachedLocation.beforeEach,
	render: () => <Remount />,
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByTestId("location")).toHaveTextContent("Latitude: 51.5");

		elapsed = 20 * 60 * 1000;
		await userEvent.click(canvas.getByRole("button", { name: "Remount" }));

		await waitFor(() => expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(2));
	},
} satisfies Story;

/** Shows no position, and logs, when the lookup throws. */
export const LocationError = {
	beforeEach: () => {
		spyOn(navigator.permissions, "query").mockRejectedValue(new Error("not supported"));
		spyOn(console, "error").mockImplementation(() => {});
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByTestId("no-location")).toBeInTheDocument();
		await expect(console.error).toHaveBeenCalled();
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	render: () => <HookError hook={useLocation} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useLocation must be used within a Location.Provider!");
	},
} satisfies Story;
