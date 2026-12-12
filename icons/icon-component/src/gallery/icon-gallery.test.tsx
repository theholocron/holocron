import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { IconGallery } from "./icon-gallery";

// The gallery's own fixtures, so the counts do not depend on which generated sets are present.
const sets = {
	one: { names: ["alpha", "beta"], sprite: "" },
	two: { names: ["gamma"], sprite: "" },
};

describe("IconGallery", () => {
	it("says how many icons match, singular for one", () => {
		render(<IconGallery sets={sets} />);
		expect(screen.getByRole("status")).toHaveTextContent("3 icons");

		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "gam" } });

		expect(screen.getByRole("status")).toHaveTextContent("1 icon");
		expect(screen.getByRole("status")).not.toHaveTextContent("icons");
	});

	it("shows a set's own count, and how many of it match while searching", () => {
		render(<IconGallery sets={sets} />);
		expect(screen.getByRole("heading", { name: "one (2)" })).toBeInTheDocument();

		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "alp" } });

		expect(screen.getByRole("heading", { name: "one (1 of 2)" })).toBeInTheDocument();
		expect(screen.queryByRole("heading", { name: /two/ })).not.toBeInTheDocument();
	});
});
