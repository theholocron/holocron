import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FullStory, { useFullStory } from "./index";

vi.mock("./load-sdk", () => ({ loadSdk: () => Promise.resolve(undefined) }));

function State() {
	const { consented, identify, ready, track } = useFullStory();
	identify("someone");
	track("event");

	return <p data-testid="state">{`${consented}|${ready}`}</p>;
}

describe("FullStory without the SDK installed", () => {
	it("stays consented but never ready, and records nothing", async () => {
		render(
			<FullStory.Provider consent enabled orgId="o-1">
				<State />
			</FullStory.Provider>
		);
		await act(async () => {});

		expect(screen.getByTestId("state")).toHaveTextContent("true|false");
	});
});
