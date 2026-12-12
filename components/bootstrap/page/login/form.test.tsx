import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./form";

function renderForm(onSubmit = vi.fn()) {
	render(
		<Provider>
			<LoginForm onSubmit={onSubmit} />
		</Provider>
	);

	return onSubmit;
}

describe("LoginForm", () => {
	it("submits the email address as the username, with the password", () => {
		const onSubmit = renderForm();
		fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "alice.carr@test.com" } });
		fireEvent.change(screen.getByLabelText(/Password/), { target: { value: "a-password" } });

		fireEvent.submit(screen.getByRole("button", { name: "Sign in" }).closest("form")!);

		expect(onSubmit).toHaveBeenCalledWith({ username: "alice.carr@test.com", password: "a-password" });
	});

	// A browser stops a submit while a required field is empty, so a story cannot reach this; the form still does
	// not trust that and checks the values itself.
	it.each([
		["both fields", "", ""],
		["the email address", "", "a-password"],
		["the password", "alice.carr@test.com", ""],
	])("does not submit with %s empty", (_name, email, password) => {
		const onSubmit = renderForm();
		fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: email } });
		fireEvent.change(screen.getByLabelText(/Password/), { target: { value: password } });

		fireEvent.submit(screen.getByRole("button", { name: "Sign in" }).closest("form")!);

		expect(onSubmit).not.toHaveBeenCalled();
	});
});
