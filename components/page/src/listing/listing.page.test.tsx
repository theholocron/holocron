import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { afterEach, describe, expect, it } from "vitest";

import {
	LISTING_PAGE_DEFAULT_USERS,
	LISTING_PAGE_EMPTY_TEST_ID,
	LISTING_PAGE_LOADING_TEST_ID,
	ListingPage,
	type ListingPageProps,
} from "./listing.page.tsx";

const NOON = new Date("2024-01-01T12:00:00");

function renderPage(props: ListingPageProps = {}) {
	return render(
		<Provider>
			<ListingPage date={NOON} {...props} />
		</Provider>
	);
}

describe("ListingPage", () => {
	afterEach(cleanup);

	it("lists the default users and greets Newton when nothing is given", () => {
		renderPage();

		expect(screen.getByText("Newton")).toBeTruthy();
		for (const user of LISTING_PAGE_DEFAULT_USERS) {
			expect(screen.getByText(user.name)).toBeTruthy();
		}
	});

	it("greets by the time of day of the date it is given", async () => {
		renderPage();

		expect(await screen.findByText("Good Afternoon")).toBeTruthy();
	});

	it("falls back to the current time when no date is given", async () => {
		render(
			<Provider>
				<ListingPage />
			</Provider>
		);

		expect(await screen.findByText(/^Good (Morning|Afternoon|Evening)$/)).toBeTruthy();
	});

	it("shows only the placeholder while loading, even with an error and users", () => {
		renderPage({ error: "nope", isLoading: true });

		expect(screen.getByTestId(LISTING_PAGE_LOADING_TEST_ID).getAttribute("aria-busy")).toBe("true");
		expect(screen.queryByRole("alert")).toBeNull();
		expect(screen.queryByText("Eleanor Sanchez")).toBeNull();
	});

	it("shows the error rather than the empty message", () => {
		renderPage({ error: new Error("Boom"), users: [] });

		expect(screen.getByRole("alert").textContent).toContain("Boom");
		expect(screen.queryByTestId(LISTING_PAGE_EMPTY_TEST_ID)).toBeNull();
	});

	it("shows the empty message with the noun", () => {
		renderPage({ noun: "pet", users: [] });

		expect(screen.getByTestId(LISTING_PAGE_EMPTY_TEST_ID).textContent).toBe("No pets yet.");
	});

	it("labels the add button with the noun", () => {
		renderPage({ noun: "member" });

		expect(screen.getByRole("button", { name: "Add a member" })).toBeTruthy();
	});

	it("calls onAdd once per press", async () => {
		let calls = 0;
		renderPage({
			onAdd: () => {
				calls += 1;
				return Promise.resolve();
			},
		});

		screen.getByRole("button", { name: "Add a rando" }).click();

		await waitFor(() => {
			expect(calls).toBe(1);
		});
	});

	it("does nothing when the button is pressed with no onAdd", async () => {
		renderPage();

		screen.getByRole("button", { name: "Add a rando" }).click();

		// The default handler resolves, so the button reaches its success state with no error raised.
		await waitFor(() => {
			expect(document.querySelector("svg.tabler-icon-check")).not.toBeNull();
		});
	});

	it("passes a rejection to onAddError", async () => {
		const errors: Error[] = [];
		renderPage({
			onAdd: () => Promise.reject(new Error("no")),
			onAddError: (error) => errors.push(error),
		});

		screen.getByRole("button", { name: "Add a rando" }).click();

		await waitFor(() => {
			expect(errors.map((error) => error.message)).toEqual(["no"]);
		});
	});
});
