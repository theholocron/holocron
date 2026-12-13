import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { DeleteRow } from "./delete-row";

// The sound is the hook's job and is tested in the sounds package: here a spy stands in for the function it returns.
const { play } = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock("@theholocron/sounds-component", () => ({
	useSound: (name?: string) => () => {
		if (name !== undefined) {
			play(name);
		}
	},
}));

function renderRow(props: Partial<React.ComponentProps<typeof DeleteRow>> = {}) {
	const onRemove = vi.fn();
	const user = userEvent.setup();
	render(
		<DeleteRow id={7} onRemove={onRemove} {...props}>
			Content
		</DeleteRow>,
		{ wrapper: Provider }
	);
	return { onRemove, user };
}

describe("DeleteRow", () => {
	it("renders its children before the remove button", () => {
		renderRow();

		const row = screen.getByText("Content");
		const button = screen.getByRole("button", { name: "Remove" });
		expect(row.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});

	it("calls onRemove with its id once per click", async () => {
		const { onRemove, user } = renderRow();

		await user.click(screen.getByRole("button", { name: "Remove" }));

		expect(onRemove).toHaveBeenCalledTimes(1);
		expect(onRemove).toHaveBeenCalledWith(7);
	});

	it("is activated by Enter and Space once focused with Tab", async () => {
		const { onRemove, user } = renderRow();

		await user.tab();
		expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();
		await user.keyboard("{Enter}");
		await user.keyboard(" ");

		expect(onRemove).toHaveBeenCalledTimes(2);
	});

	it("uses the label as the accessible name", () => {
		renderRow({ label: "Delete the contact" });

		expect(screen.getByRole("button", { name: "Delete the contact" })).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
	});

	it("hides the icon from assistive technology and sizes it with iconSize", () => {
		renderRow({ iconSize: 30 });

		const icon = screen.getByRole("button", { name: "Remove" }).querySelector("svg");
		expect(icon).toHaveAttribute("aria-hidden", "true");
		expect(icon).toHaveAttribute("width", "30");
	});

	it("passes the remaining props to the row", () => {
		renderRow({ "aria-label": "A row", className: "custom", id: 3 });

		expect(screen.getByLabelText("A row")).toHaveClass("custom");
	});

	it("plays its sound when the remove button is clicked, and none without a sound", async () => {
		play.mockClear();
		const { onRemove, user } = renderRow({ sound: "sd-clicky" });

		await user.click(screen.getByRole("button", { name: "Remove" }));

		expect(play).toHaveBeenCalledExactlyOnceWith("sd-clicky");
		expect(onRemove).toHaveBeenCalledWith(7);
	});

	it("is silent when no sound is set", async () => {
		play.mockClear();
		const { user } = renderRow();

		await user.click(screen.getByRole("button", { name: "Remove" }));

		expect(play).not.toHaveBeenCalled();
	});
});
