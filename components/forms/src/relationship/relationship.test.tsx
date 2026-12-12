import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { Relationship } from "./index";

const fields = { firstName: "", lastName: "", relationship: "" };

describe("Relationship", () => {
	it("offers the built-in relationships and the default label and hint", async () => {
		const user = userEvent.setup();
		render(
			<Provider>
				<Relationship fields={fields} index={0} onChange={vi.fn()} />
			</Provider>
		);

		await user.click(screen.getByLabelText("Relationship"));

		expect(screen.getByPlaceholderText("e.g. father, mother, spouse")).toBeInTheDocument();
		expect(screen.getByRole("option", { name: "Colleague" })).toBeInTheDocument();
		expect(screen.getByRole("option", { name: "Pet" })).toBeInTheDocument();
	});

	it("maps the name inputs to firstName and lastName and passes the index", async () => {
		const onChange = vi.fn();
		const user = userEvent.setup();
		render(
			<Provider>
				<Relationship fields={fields} index={7} onChange={onChange} />
			</Provider>
		);

		await user.type(screen.getByLabelText("First Name"), "A");
		await user.type(screen.getByLabelText("Last Name"), "B");

		expect(onChange.mock.calls).toEqual([
			["firstName", "A", 7],
			["lastName", "B", 7],
		]);
	});
});
