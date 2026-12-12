import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Configuration, { type IConfiguration, useConfiguration } from "./index";

function Show() {
	return <pre data-testid="conf">{JSON.stringify(useConfiguration())}</pre>;
}

function read(conf: IConfiguration) {
	render(
		<Configuration.Provider conf={conf}>
			<Show />
		</Configuration.Provider>
	);

	return (JSON.parse(screen.getByTestId("conf").textContent) as IConfiguration).application;
}

describe("Configuration", () => {
	it("derives the slug from the id and the title from the name", () => {
		expect(read({ application: { id: "My App", name: "my app" } })).toMatchObject({
			slug: "my-app",
			title: "My App",
		});
	});

	it("kebab-cases a slug and keeps a title it is given", () => {
		expect(read({ application: { id: "x", name: "y", slug: "Some Slug", title: "Own title" } })).toMatchObject({
			slug: "some-slug",
			title: "Own title",
		});
	});

	it("keeps the rest of the configuration", () => {
		expect(read({ application: { id: "x", name: "y", version: "2.0.0", description: "d" } })).toMatchObject({
			description: "d",
			version: "2.0.0",
		});
	});

	it("keeps the same value while the configuration does not change", () => {
		const values: IConfiguration[] = [];
		const conf: IConfiguration = { application: { id: "x", name: "y" } };
		function Collect() {
			values.push(useConfiguration());
			return null;
		}
		const ui = (
			<Configuration.Provider conf={conf}>
				<Collect />
			</Configuration.Provider>
		);
		const { rerender } = render(ui);
		rerender(ui);

		expect(values[0]).toBe(values[values.length - 1]);
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Show />)).toThrow("useConfiguration must be used within Configuration.Provider!");
	});
});
