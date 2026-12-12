import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { Select, type SelectProps } from "./index";

// Every behaviour the old combobox gave `Select`, so that none is lost without a failing test.
function setup(props: Partial<SelectProps> = {}) {
	const user = userEvent.setup();
	render(
		<Provider>
			<Select label="Pets" options={["Dog", "Cat", "Catfish"]} {...props} />
		</Provider>
	);
	return { input: screen.getByLabelText(/^Pets/), user };
}

const optionTexts = () => screen.queryAllByRole("option").map((option) => option.textContent);

describe("Select filtering", () => {
	it("filters the options without regard to case or surrounding spaces", async () => {
		const { input, user } = setup();

		await user.type(input, " CAT ");

		expect(optionTexts()).toEqual(["Cat", "Catfish"]);
	});

	it("keeps every option when the text is an exact match", async () => {
		const { input, user } = setup();

		await user.type(input, "Cat");

		expect(screen.getAllByRole("option")).toHaveLength(3);
	});

	it("shows every option again when the text is cleared", async () => {
		const { input, user } = setup();

		await user.type(input, "Dog");
		await user.clear(input);

		expect(optionTexts()).toEqual(["Dog", "Cat", "Catfish"]);
	});

	it("shows no list at all when nothing matches (the empty state)", async () => {
		const { input, user } = setup();

		await user.type(input, "Zebra");

		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
		expect(screen.queryAllByRole("option")).toHaveLength(0);
	});
});

describe("Select opening and closing", () => {
	it("opens on focus and on click, and not before", async () => {
		const { input, user } = setup();
		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

		await user.click(input);

		expect(screen.getByRole("listbox")).toBeInTheDocument();
		expect(input).toHaveAttribute("aria-expanded", "true");
	});

	it("closes on Escape and keeps the typed text", async () => {
		const { input, user } = setup();

		await user.type(input, "Ca");
		await user.keyboard("{Escape}");

		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
		expect(input).toHaveValue("Ca");
		expect(input).toHaveAttribute("aria-expanded", "false");
	});

	it("goes back to the picked option when the text is abandoned", async () => {
		const { input, user } = setup({ defaultValue: "Cat" });

		await user.clear(input);
		await user.type(input, "Zebra");
		await user.tab();

		expect(input).toHaveValue("Cat");
		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
	});

	it("goes back to empty when nothing was ever picked", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ onChange });

		await user.type(input, "Dog");
		await user.tab();

		expect(input).toHaveValue("");
		expect(onChange).not.toHaveBeenCalled();
	});
});

describe("Select keyboard", () => {
	it("walks down the options and picks the highlighted one with Enter", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ onChange });

		await user.click(input);
		await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

		expect(input).toHaveValue("Cat");
		expect(onChange).toHaveBeenCalledExactlyOnceWith("Cat");
	});

	it("starts from the last option with ArrowUp and wraps at both ends", async () => {
		const { input, user } = setup();

		await user.click(input);
		await user.keyboard("{ArrowUp}");
		expect(screen.getByRole("option", { name: "Catfish" })).toHaveAttribute("aria-selected", "true");

		await user.keyboard("{ArrowDown}");
		expect(screen.getByRole("option", { name: "Dog" })).toHaveAttribute("aria-selected", "true");
	});

	it("points aria-activedescendant at the highlighted option", async () => {
		const { input, user } = setup();

		await user.click(input);
		await user.keyboard("{ArrowDown}");

		expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Dog" }).id);
	});

	it("opens the list with an arrow key after Escape", async () => {
		const { input, user } = setup();

		await user.click(input);
		await user.keyboard("{Escape}{ArrowDown}");

		expect(screen.getByRole("listbox")).toBeInTheDocument();
	});

	it("does nothing on Enter when no option is highlighted", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ onChange });

		await user.type(input, "Dog");
		await user.keyboard("{Enter}");

		expect(onChange).not.toHaveBeenCalled();
	});

	it("picks an option without an onChange handler", async () => {
		const { input, user } = setup();

		await user.type(input, "Dog");
		await user.keyboard("{ArrowDown}{Enter}");

		expect(input).toHaveValue("Dog");
	});

	it("drops the highlight when the text changes", async () => {
		const { input, user } = setup();

		await user.click(input);
		await user.keyboard("{ArrowDown}");
		await user.type(input, "c");

		expect(input).not.toHaveAttribute("aria-activedescendant");
	});
});

describe("Select picking", () => {
	it("picks an option with the pointer and reports it", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ onChange });

		await user.click(input);
		await user.click(screen.getByRole("option", { name: "Catfish" }));

		expect(input).toHaveValue("Catfish");
		expect(onChange).toHaveBeenCalledExactlyOnceWith("Catfish");
		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
	});

	it("starts from a default value, even one that is not an option", () => {
		const { input } = setup({ defaultValue: "Axolotl" });

		expect(input).toHaveValue("Axolotl");
	});
});

describe("Select creating", () => {
	it("does not offer to create unless it is allowed", async () => {
		const { input, user } = setup();

		await user.type(input, "Panda");

		expect(screen.queryByText(/Create/)).not.toBeInTheDocument();
	});

	it("does not offer to create an empty or blank option", async () => {
		const { input, user } = setup({ canCreate: true });

		await user.type(input, "   ");

		expect(screen.queryByText(/Create/)).not.toBeInTheDocument();
	});

	it("does not offer to create an option that already exists", async () => {
		const { input, user } = setup({ canCreate: true });

		await user.type(input, "Dog");

		expect(screen.queryByText(/Create/)).not.toBeInTheDocument();
	});

	it("creates an option with a click, reports it and keeps it in the list", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ canCreate: true, onChange });

		await user.type(input, "Panda");
		await user.click(screen.getByRole("option", { name: "+ Create Panda" }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith("Panda");
		expect(input).toHaveValue("Panda");

		await user.click(input);
		expect(screen.getByRole("option", { name: "Panda" })).toBeInTheDocument();
	});

	it("reaches the create option with the keyboard", async () => {
		const onChange = vi.fn();
		const { input, user } = setup({ canCreate: true, onChange });

		await user.type(input, "Panda");
		await user.keyboard("{ArrowDown}{Enter}");

		expect(onChange).toHaveBeenCalledExactlyOnceWith("Panda");
	});
});

describe("Select accessibility and state", () => {
	it("has the combobox role, a label as its name and a listbox of options", async () => {
		const { input, user } = setup();

		expect(screen.getByRole("combobox", { name: "Pets" })).toBe(input);
		await user.click(input);
		expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
		expect(input).toHaveAttribute("aria-haspopup", "listbox");
	});

	it("marks the input invalid and describes the error", () => {
		const { input } = setup({ error: "Pick a pet" });

		expect(input).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText("Pick a pet")).toBeInTheDocument();
		expect(input.getAttribute("aria-describedby")).toContain(screen.getByText("Pick a pet").id);
	});

	it("describes the field with its description", () => {
		const { input } = setup({ description: "Lives with you" });

		expect(input.getAttribute("aria-describedby")).toContain(screen.getByText("Lives with you").id);
	});

	it("marks a required field", () => {
		const { input } = setup({ required: true });

		expect(input).toBeRequired();
		expect(screen.getByText("*")).toBeInTheDocument();
	});

	it("shows the placeholder", () => {
		setup({ placeholder: "Pick one" });

		expect(screen.getByPlaceholderText("Pick one")).toBeInTheDocument();
	});

	it("does not take focus or open when disabled", async () => {
		const { input, user } = setup({ disabled: true });

		await user.click(input);

		expect(input).toBeDisabled();
		expect(input).not.toHaveFocus();
		expect(screen.queryAllByRole("option")).toHaveLength(0);
	});

	it("passes layout props to the field", () => {
		setup({ "data-testid": "field" } as Partial<SelectProps>);

		expect(screen.getByTestId("field")).toContainElement(screen.getByLabelText("Pets"));
	});
});
