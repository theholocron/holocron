import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it } from "vitest";

import { AddAdditional } from "./add-additional";

function renderList(props: Partial<React.ComponentProps<typeof AddAdditional>> = {}) {
	const user = userEvent.setup();
	render(<AddAdditional {...props}>{(id) => <span data-testid={`row-${id}`}>Row {id}</span>}</AddAdditional>, {
		wrapper: Provider,
	});
	return { user };
}

describe("AddAdditional", () => {
	it("starts with row 0", () => {
		renderList();

		expect(screen.getAllByTestId(/^row-/)).toHaveLength(1);
		expect(screen.getByTestId("row-0")).toBeInTheDocument();
	});

	it("appends rows with increasing ids", async () => {
		const { user } = renderList();

		await user.click(screen.getByRole("button", { name: "Add" }));
		await user.click(screen.getByRole("button", { name: "Add" }));

		expect(screen.getAllByTestId(/^row-/).map((row) => row.dataset.testid)).toEqual(["row-0", "row-1", "row-2"]);
	});

	it("removes only the row whose button is pressed", async () => {
		const { user } = renderList({ "data-testid": "list" });
		await user.click(screen.getByRole("button", { name: "Add" }));

		await user.click(within(screen.getByTestId("list-delete-1")).getByRole("button", { name: "Remove" }));

		expect(screen.getByTestId("row-0")).toBeInTheDocument();
		expect(screen.queryByTestId("row-1")).not.toBeInTheDocument();
	});

	it("names the stack and the rows from data-testid", () => {
		renderList({ "data-testid": "contacts" });

		expect(screen.getByTestId("contacts")).toBeInTheDocument();
		expect(screen.getByTestId("contacts-delete-0")).toBeInTheDocument();
	});

	it("aligns the rows to the end unless told otherwise", () => {
		renderList({ "data-testid": "list" });

		// Chromium serializes the computed `flex-end` as `flow-end`.
		expect(screen.getByTestId("list-delete-0")).toHaveStyle({ alignItems: "flow-end" });
	});

	it("passes the remaining props to the stack", () => {
		renderList({ "aria-label": "Contacts", className: "mine" });

		expect(screen.getByLabelText("Contacts")).toHaveClass("mine");
	});
});
