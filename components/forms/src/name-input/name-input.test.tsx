import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { NameInput, type NameInputProps } from "./index";

function setup(props: Partial<NameInputProps> = {}) {
	const onChange = vi.fn();
	const user = userEvent.setup();
	const view = (next: Partial<NameInputProps>) => (
		<Provider>
			<NameInput onChange={onChange} user={{}} {...props} {...next} />
		</Provider>
	);
	const { rerender } = render(view({}));
	return { onChange, rerender: (next: Partial<NameInputProps>) => rerender(view(next)), user };
}

describe("NameInput", () => {
	it("reports every keystroke with the field, the whole value and the index", async () => {
		const { onChange, user } = setup({ index: 4 });

		await user.type(screen.getByLabelText("First Name"), "Ob");

		expect(onChange.mock.calls).toEqual([
			["name.first", "O", 4],
			["name.first", "Ob", 4],
		]);
	});

	it("reports no index when it has none", async () => {
		const { onChange, user } = setup();

		await user.type(screen.getByLabelText("Last Name"), "K");

		expect(onChange).toHaveBeenCalledExactlyOnceWith("name.last", "K", undefined);
	});

	it("starts from the user it is given and keeps its own value after that", async () => {
		const { rerender, user } = setup({ user: { name: { first: "Ahsoka", last: "Tano" } } });

		await user.type(screen.getByLabelText("First Name"), "!");
		rerender({ user: { name: { first: "Other" } } });

		expect(screen.getByLabelText("First Name")).toHaveValue("Ahsoka!");
		expect(screen.getByLabelText("Last Name")).toHaveValue("Tano");
	});
});
