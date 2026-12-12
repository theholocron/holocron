import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRequireUser } from "./use-require-user";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("useRequireUser", () => {
	beforeEach(() => push.mockClear());

	it("sends a visitor to /login", () => {
		renderHook(() => useRequireUser(null));

		expect(push).toHaveBeenCalledWith("/login");
	});

	it("leaves a signed-in user where they are", () => {
		renderHook(() => useRequireUser({ id: "1", name: "Alice", token: "t" }));

		expect(push).not.toHaveBeenCalled();
	});
});
