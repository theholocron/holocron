import { render, screen } from "@testing-library/react";
import { type TSessionStorage } from "@theholocron/storage-utils";
import { describe, expect, it, vi } from "vitest";

import { useConfiguration } from "../configuration/index";
import { useEnvironment } from "../environment/index";
import { useFullStory } from "../fullstory/index";
import { useKonami } from "../konami/index";
import { useLoading } from "../loading/index";
import { useLocation } from "../location/index";
import { useStorage } from "../storage/index";
import { Bootstrap } from "./index";

function Probe() {
	const environment = useEnvironment();
	const storage = useStorage();
	const { application } = useConfiguration();
	useKonami();
	useLoading();
	useLocation();

	return (
		<p data-testid="probe">
			{application.title}|{environment}|{JSON.stringify(storage.getFrom("environment"))}
		</p>
	);
}

describe("Bootstrap", () => {
	it("provides every context to its children", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "staging");
		vi.spyOn(console, "error").mockImplementation(() => {});

		render(
			<Bootstrap conf={{ application: { id: "app", name: "an app" } }} loader={<p>loading</p>}>
				<Probe />
			</Bootstrap>
		);

		expect(screen.getByTestId("probe")).toHaveTextContent("An App|staging");
		vi.unstubAllEnvs();
	});

	it("records the application and environment in the session store", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "test");
		let store: TSessionStorage | undefined;
		function Capture() {
			store = useStorage();
			return null;
		}

		render(
			<Bootstrap conf={{ application: { id: "app", name: "An App" } }} loader={<p>loading</p>}>
				<Capture />
			</Bootstrap>
		);

		expect(store?.getFrom("application")).toMatchObject({ id: "app", name: "An App" });
		expect(store?.getFrom("environment")).toBe("test");
		vi.unstubAllEnvs();
	});

	it("nests FullStory only when asked", () => {
		function Use() {
			return <p data-testid="fs">{String(useFullStory().consented)}</p>;
		}
		vi.spyOn(console, "error").mockImplementation(() => {});
		const conf = { application: { id: "app", name: "an app" } };

		expect(() =>
			render(
				<Bootstrap conf={conf} loader={<p>loading</p>}>
					<Use />
				</Bootstrap>
			)
		).toThrow("useFullStory must be used within FullStory.Provider!");

		render(
			<Bootstrap conf={conf} fullstory={{}} loader={<p>loading</p>}>
				<Use />
			</Bootstrap>
		);
		expect(screen.getByTestId("fs")).toHaveTextContent("false");
	});
});
