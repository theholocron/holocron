import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Loading, { useLoading } from "./index";

function Controls() {
	const { isLoading, setLoading } = useLoading();

	return (
		<div>
			<p data-testid="state">{String(isLoading)}</p>
			<button onClick={() => setLoading?.(true)} type="button">
				start
			</button>
			<button onClick={() => setLoading?.(false)} type="button">
				stop
			</button>
		</div>
	);
}

const Spinner = () => <p>spinner</p>;

describe("Loading", () => {
	it("renders the children until loading starts", () => {
		render(
			<Loading.Provider loader={<Spinner />}>
				<Controls />
			</Loading.Provider>
		);

		expect(screen.getByTestId("state")).toHaveTextContent("false");
		expect(screen.queryByText("spinner")).not.toBeInTheDocument();
	});

	it("renders a loader element in place of the children while loading", () => {
		render(
			<Loading.Provider loader={<Spinner />}>
				<Controls />
			</Loading.Provider>
		);

		fireEvent.click(screen.getByText("start"));

		expect(screen.getByText("spinner")).toBeInTheDocument();
		expect(screen.queryByTestId("state")).not.toBeInTheDocument();
	});

	it("renders a loader component, and the children again when loading stops", () => {
		let set: ((isLoading: boolean) => void) | undefined;
		function Capture() {
			set = useLoading().setLoading;
			return <p>children</p>;
		}
		render(
			<Loading.Provider loader={Spinner}>
				<Capture />
			</Loading.Provider>
		);

		act(() => set?.(true));
		expect(screen.getByText("spinner")).toBeInTheDocument();

		act(() => set?.(false));
		expect(screen.getByText("children")).toBeInTheDocument();
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Controls />)).toThrow("useLoading must be used within Loading.Provider!");
	});
});
