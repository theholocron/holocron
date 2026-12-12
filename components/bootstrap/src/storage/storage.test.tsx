import { render } from "@testing-library/react";
import { type TSessionStorage } from "@theholocron/storage-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Storage, { useStorage } from "./index";

type StorageConf = React.ComponentProps<typeof Storage.Provider>["conf"];

describe("Storage", () => {
	beforeEach(() => {
		window.sessionStorage.clear();
	});

	function capture(conf: StorageConf) {
		let store: TSessionStorage | undefined;
		function Capture() {
			store = useStorage();
			return null;
		}
		render(
			<Storage.Provider conf={conf}>
				<Capture />
			</Storage.Provider>
		);

		return store as TSessionStorage;
	}

	it("records the application name and version", () => {
		const store = capture({ id: "app", name: "An App", version: "1.2.3" });

		expect(store.getFrom("application.name")).toBe("An App");
		expect(store.getFrom("build.version")).toBe("1.2.3");
	});

	it("records version 0.0.0 when there is none", () => {
		expect(capture({ id: "app", name: "An App" }).getFrom("build.version")).toBe("0.0.0");
	});

	it("keeps what was stored before a reload", () => {
		capture({ id: "app", name: "An App" }).sendTo("user.location", { timestamp: 1 });

		// A reload builds a new store, which writes the application name and version before anything is read.
		const reloaded = capture({ id: "app", name: "An App" });

		expect(reloaded.getFrom("user.location")).toEqual({ timestamp: 1 });
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		function Bare() {
			useStorage();
			return null;
		}

		expect(() => render(<Bare />)).toThrow("useStorage must be used within Storage.Provider!");
	});
});
