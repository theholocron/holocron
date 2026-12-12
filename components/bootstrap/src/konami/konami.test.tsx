import { act, fireEvent, render, screen } from "@testing-library/react";
import { konami } from "@theholocron/misc-utils";
import { describe, expect, it, vi } from "vitest";

import Konami, { useKonami } from "./index";

function Show() {
	return <p data-testid="entered">{String(useKonami())}</p>;
}

function press(codes: readonly string[]) {
	for (const code of codes) {
		act(() => {
			fireEvent.keyDown(document, { code });
		});
	}
}

describe("Konami", () => {
	it("turns on when the code is entered", () => {
		render(
			<Konami.Provider>
				<Show />
			</Konami.Provider>
		);
		expect(screen.getByTestId("entered")).toHaveTextContent("false");

		press(konami.CODE);

		expect(screen.getByTestId("entered")).toHaveTextContent("true");
	});

	it("stays off for other keys", () => {
		render(
			<Konami.Provider>
				<Show />
			</Konami.Provider>
		);

		press(["KeyH", "KeyI"]);

		expect(screen.getByTestId("entered")).toHaveTextContent("false");
	});

	it("stops listening once the code is entered and when it unmounts", () => {
		const remove = vi.spyOn(document, "removeEventListener");
		const { unmount } = render(
			<Konami.Provider>
				<Show />
			</Konami.Provider>
		);

		press(konami.CODE);
		expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));

		remove.mockClear();
		unmount();
		expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Show />)).toThrow("useKonami must be used within Konami.Provider!");
	});
});
