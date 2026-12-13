import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { AddRow } from "./add-row";

// The sound is the hook's job and is tested in the sounds package: here a spy stands in for the function it returns.
const { play } = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock("@theholocron/sounds-component", () => ({
	useSound: (name?: string) => () => {
		if (name !== undefined) {
			play(name);
		}
	},
}));

// An outlined button draws its border; a quiet one keeps it transparent.
const isOutlined = (button: HTMLElement) => getComputedStyle(button).borderTopColor !== "rgba(0, 0, 0, 0)";

function renderButton(props: React.ComponentProps<typeof AddRow> = {}) {
	const user = userEvent.setup({ pointerEventsCheck: 0 });
	render(<AddRow {...props} />, { wrapper: Provider });
	return { user };
}

describe("AddRow", () => {
	it("says Add and is outlined by default", () => {
		renderButton();

		const button = screen.getByRole("button", { name: "Add" });
		expect(isOutlined(button)).toBe(true);
		expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
	});

	it("shows the given label and variant", () => {
		renderButton({ children: "Add a phone", variant: "quiet" });

		expect(isOutlined(screen.getByRole("button", { name: "Add a phone" }))).toBe(false);
	});

	it("calls onClick for a click and for the keyboard", async () => {
		const onClick = vi.fn();
		const { user } = renderButton({ onClick });

		await user.click(screen.getByRole("button", { name: "Add" }));
		await user.keyboard("{Enter}");
		await user.keyboard(" ");

		expect(onClick).toHaveBeenCalledTimes(3);
	});

	it("does nothing when disabled", async () => {
		const onClick = vi.fn();
		const { user } = renderButton({ disabled: true, onClick });

		await user.click(screen.getByRole("button", { name: "Add" }));
		await user.keyboard("{Enter}");

		expect(onClick).not.toHaveBeenCalled();
	});

	it("passes the button attributes through", () => {
		renderButton({ name: "add", type: "submit" });

		const button = screen.getByRole("button", { name: "Add" });
		expect(button).toHaveAttribute("type", "submit");
		expect(button).toHaveAttribute("name", "add");
	});

	it("lets an icon replace the plus icon", () => {
		renderButton({ icon: <span data-testid="mine" /> });

		expect(screen.getByTestId("mine")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Add" }).querySelector("svg")).toBeNull();
	});

	it("plays its sound and still calls onClick", async () => {
		play.mockClear();
		const onClick = vi.fn();
		const { user } = renderButton({ onClick, sound: "ps5-snappy" });

		await user.click(screen.getByRole("button", { name: "Add" }));

		expect(play).toHaveBeenCalledExactlyOnceWith("ps5-snappy");
		expect(onClick).toHaveBeenCalledOnce();
	});

	it("is silent when it is disabled", async () => {
		play.mockClear();
		const { user } = renderButton({ disabled: true, sound: "ps5-snappy" });
		await user.click(screen.getByRole("button", { name: "Add" }));
		expect(play).not.toHaveBeenCalled();
	});
});
