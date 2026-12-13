import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Environment from "../environment/index";
import FullStory, { type FullStoryContext, type FullStoryProps, useFullStory } from "./index";

const sdk = vi.hoisted(() => {
	const state = { initialized: false };

	return {
		Fullstory: vi.fn(),
		init: vi.fn(() => {
			state.initialized = true;
		}),
		isInitialized: vi.fn(() => state.initialized),
		state,
	};
});

vi.mock("@fullstory/browser", () => ({
	Fullstory: sdk.Fullstory,
	init: sdk.init,
	isInitialized: sdk.isInitialized,
}));

let api: FullStoryContext;

function Capture() {
	api = useFullStory();

	return <p data-testid="state">{`${api.consented}|${api.ready}`}</p>;
}

async function mount(props: FullStoryProps) {
	const view = render(
		<FullStory.Provider {...props}>
			<Capture />
		</FullStory.Provider>
	);
	await act(async () => {});

	return view;
}

const on = { consent: true, enabled: true, orgId: "o-ABC123-na1" };

describe("FullStory", () => {
	beforeEach(() => {
		sdk.state.initialized = false;
		vi.clearAllMocks();
	});

	it("does nothing without an org id, `enabled` or consent", async () => {
		await mount({ consent: true, enabled: true });
		await mount({ consent: true, orgId: "o-1" });
		await mount({ enabled: true, orgId: "o-1" });

		expect(sdk.init).not.toHaveBeenCalled();
		expect(sdk.Fullstory).not.toHaveBeenCalled();
		expect(screen.getAllByTestId("state")[0]).toHaveTextContent("false|false");
	});

	it("starts once everything is on, in `devMode` when there is no Environment", async () => {
		await mount(on);

		expect(sdk.init).toHaveBeenCalledWith({ devMode: false, orgId: "o-ABC123-na1" });
		expect(sdk.Fullstory).toHaveBeenCalledWith("setIdentity", { consent: true });
		expect(screen.getByTestId("state")).toHaveTextContent("true|true");
	});

	it("passes a host and `devMode` through", async () => {
		await mount({ ...on, devMode: true, host: "relay.example.com" });

		expect(sdk.init).toHaveBeenCalledWith({ devMode: true, host: "relay.example.com", orgId: "o-ABC123-na1" });
	});

	it("uses `devMode` outside production and not in production", async () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "staging");
		render(
			<Environment.Provider>
				<FullStory.Provider {...on}>
					<Capture />
				</FullStory.Provider>
			</Environment.Provider>
		);
		await act(async () => {});
		expect(sdk.init).toHaveBeenLastCalledWith(expect.objectContaining({ devMode: true }));

		sdk.state.initialized = false;
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "production");
		render(
			<Environment.Provider>
				<FullStory.Provider {...on}>
					<Capture />
				</FullStory.Provider>
			</Environment.Provider>
		);
		await act(async () => {});
		expect(sdk.init).toHaveBeenLastCalledWith(expect.objectContaining({ devMode: false }));
		vi.unstubAllEnvs();
	});

	it("sends only the opaque id unless properties are passed", async () => {
		await mount(on);

		act(() => api.identify("user-1"));
		expect(sdk.Fullstory).toHaveBeenLastCalledWith("setIdentity", { uid: "user-1" });

		act(() => api.identify("user-1", { displayName: "Ada" }));
		expect(sdk.Fullstory).toHaveBeenLastCalledWith("setIdentity", {
			properties: { displayName: "Ada" },
			uid: "user-1",
		});
	});

	it("holds an identity until recording starts, and never sends it without consent", async () => {
		function Early() {
			const { identify } = useFullStory();
			React.useEffect(() => identify("early"), [identify]);

			return null;
		}
		const { rerender } = render(
			<FullStory.Provider orgId="o-1" enabled>
				<Early />
			</FullStory.Provider>
		);
		await act(async () => {});
		expect(sdk.Fullstory).not.toHaveBeenCalled();

		rerender(
			<FullStory.Provider orgId="o-1" enabled consent>
				<Early />
			</FullStory.Provider>
		);
		await act(async () => {});

		expect(sdk.Fullstory).toHaveBeenCalledWith("setIdentity", { uid: "early" });
	});

	it("anonymizes and tracks", async () => {
		await mount(on);

		act(() => api.track("Subscribed", { plan: "pro" }));
		expect(sdk.Fullstory).toHaveBeenLastCalledWith("trackEvent", {
			name: "Subscribed",
			properties: { plan: "pro" },
		});

		act(() => api.track("Opened"));
		expect(sdk.Fullstory).toHaveBeenLastCalledWith("trackEvent", { name: "Opened", properties: {} });

		act(() => api.anonymize());
		expect(sdk.Fullstory).toHaveBeenLastCalledWith("setIdentity", { anonymous: true });
	});

	it("ignores identify, anonymize and track before recording starts", async () => {
		await mount({ orgId: "o-1" });

		act(() => {
			api.identify("a");
			api.track("x");
			api.anonymize();
		});

		expect(sdk.Fullstory).not.toHaveBeenCalled();
	});

	it("stops capture when consent is revoked and restarts it when given again", async () => {
		const { rerender } = await mount(on);
		sdk.Fullstory.mockClear();

		rerender(
			<FullStory.Provider {...on} consent={false}>
				<Capture />
			</FullStory.Provider>
		);
		await act(async () => {});
		expect(sdk.Fullstory.mock.calls).toEqual([
			["setIdentity", { consent: false }],
			["setIdentity", { anonymous: true }],
			["shutdown"],
		]);
		expect(screen.getByTestId("state")).toHaveTextContent("false|false");

		sdk.init.mockClear();
		rerender(
			<FullStory.Provider {...on}>
				<Capture />
			</FullStory.Provider>
		);
		await act(async () => {});
		expect(sdk.init).not.toHaveBeenCalled();
		expect(sdk.Fullstory).toHaveBeenCalledWith("restart");
	});

	it("does not start when consent is revoked before the SDK has loaded", async () => {
		const { rerender, unmount } = render(
			<FullStory.Provider {...on}>
				<Capture />
			</FullStory.Provider>
		);
		rerender(
			<FullStory.Provider {...on} consent={false}>
				<Capture />
			</FullStory.Provider>
		);
		await act(async () => {});

		expect(sdk.Fullstory).not.toHaveBeenCalled();
		unmount();
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Capture />)).toThrow("useFullStory must be used within FullStory.Provider!");
	});
});
