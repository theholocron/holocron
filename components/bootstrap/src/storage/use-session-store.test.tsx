import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSessionStore } from "./use-session-store";

describe("useSessionStore", () => {
	it("records the name and a default version", () => {
		const { result } = renderHook(() => useSessionStore({ id: "store-hook", name: "Store" }));

		expect(result.current.getFrom("application.name")).toBe("Store");
		expect(result.current.getFrom("build.version")).toBe("0.0.0");
	});
});
