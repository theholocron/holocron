import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Environment, { useEnvironment } from "./index";

function Show() {
	return <p data-testid="environment">{useEnvironment()}</p>;
}

function renderEnvironment() {
	const { container } = render(
		<Environment.Provider>
			<Show />
		</Environment.Provider>
	);

	return container.textContent;
}

describe("Environment", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("prefers NEXT_PUBLIC_ENVIRONMENT", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "staging");
		vi.stubEnv("NODE_ENV", "test");

		expect(renderEnvironment()).toBe("staging");
	});

	it("falls back to NODE_ENV, then ENVIRONMENT", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "");
		vi.stubEnv("NODE_ENV", "test");
		expect(renderEnvironment()).toBe("test");

		vi.stubEnv("NODE_ENV", "");
		vi.stubEnv("ENVIRONMENT", "development");
		expect(renderEnvironment()).toBe("development");
	});

	it("skips a value that is not an environment", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "preview");
		vi.stubEnv("NODE_ENV", "development");

		expect(renderEnvironment()).toBe("development");
	});

	it("is production when nothing is set", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "");
		vi.stubEnv("NODE_ENV", "");
		vi.stubEnv("ENVIRONMENT", "");

		expect(renderEnvironment()).toBe("production");
	});

	it("is production when there is no process", () => {
		vi.stubGlobal("process", undefined);

		expect(renderEnvironment()).toBe("production");
		vi.unstubAllGlobals();
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Show />)).toThrow("useEnvironment must be used within Environment.Provider!");
	});
});
