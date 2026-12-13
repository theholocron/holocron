import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AddButton } from "./add-button";

// The sound is the hook's job and is tested in the sounds package: here a spy stands in for the function it returns.
const { play } = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock("@theholocron/sounds-component", () => ({
	useSound: (name?: string) => () => {
		if (name !== undefined) {
			play(name);
		}
	},
}));

// Fake timers are driven by hand, so the click is a plain event and the promise is let settle inside `act`.
const click = (element: HTMLElement) => act(async () => void fireEvent.click(element));

function renderButton(props: Partial<React.ComponentProps<typeof AddButton>> = {}) {
	const onClick = props.onClick ?? vi.fn(() => Promise.resolve());
	const view = render(
		<AddButton {...props} onClick={onClick}>
			Add
		</AddButton>,
		{ wrapper: Provider }
	);
	return { onClick, ...view };
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("AddButton", () => {
	it("keeps the success state for 5000 milliseconds by default", async () => {
		renderButton();

		await click(screen.getByRole("button", { name: "Add" }));
		expect(screen.getByRole("img", { name: "Added" })).toBeInTheDocument();

		await act(() => vi.advanceTimersByTimeAsync(4999));
		expect(screen.getByRole("img", { name: "Added" })).toBeInTheDocument();

		await act(() => vi.advanceTimersByTimeAsync(1));
		expect(screen.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
	});

	it("keeps the success state for the given timeout", async () => {
		renderButton({ timeout: 1000 });

		await click(screen.getByRole("button", { name: "Add" }));
		await act(() => vi.advanceTimersByTimeAsync(1000));

		expect(screen.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
	});

	it("restarts the success timer when it is clicked again during the success state", async () => {
		renderButton({ timeout: 1000 });

		await click(screen.getByRole("button", { name: "Add" }));
		await act(() => vi.advanceTimersByTimeAsync(600));
		await click(screen.getByRole("img", { name: "Added" }));
		await act(() => vi.advanceTimersByTimeAsync(600));

		// 1200 ms after the first click, but only 600 after the second.
		expect(screen.getByRole("img", { name: "Added" })).toBeInTheDocument();
		await act(() => vi.advanceTimersByTimeAsync(400));
		expect(screen.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
	});

	it("can be removed during the success state", async () => {
		const { unmount } = renderButton();

		await click(screen.getByRole("button", { name: "Add" }));
		unmount();

		expect(vi.getTimerCount()).toBe(0);
	});

	it("passes an Error from a rejected onClick to onError and shows no success", async () => {
		const error = new Error("boom");
		const onError = vi.fn();
		renderButton({ onClick: () => Promise.reject(error), onError });

		await click(screen.getByRole("button", { name: "Add" }));

		expect(onError).toHaveBeenCalledExactlyOnceWith(error);
		expect(screen.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
	});

	it("wraps a rejection that is not an Error", async () => {
		const onError = vi.fn();
		renderButton({ onClick: () => Promise.reject("plain text"), onError });

		await click(screen.getByRole("button", { name: "Add" }));

		const reported = onError.mock.calls[0]?.[0] as unknown;
		expect(reported).toBeInstanceOf(Error);
		expect((reported as Error).message).toBe("plain text");
	});

	it("survives a rejection with no onError", async () => {
		renderButton({ onClick: () => Promise.reject(new Error("ignored")) });

		await click(screen.getByRole("button", { name: "Add" }));

		expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
	});

	it("passes the button attributes through", () => {
		renderButton({ name: "add", type: "submit" });

		expect(screen.getByRole("button", { name: "Add" })).toHaveAttribute("type", "submit");
	});

	it("plays its sound when it is clicked, and runs the work", async () => {
		play.mockClear();
		const { onClick } = renderButton({ sound: "ps5-snappy" });

		await click(screen.getByRole("button", { name: "Add" }));

		expect(play).toHaveBeenCalledExactlyOnceWith("ps5-snappy");
		expect(onClick).toHaveBeenCalledOnce();
	});

	it("is silent when it has no sound", async () => {
		play.mockClear();
		renderButton();

		await click(screen.getByRole("button", { name: "Add" }));

		expect(play).not.toHaveBeenCalled();
	});
});
