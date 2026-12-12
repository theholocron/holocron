import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reducer, useAuth, type User } from "./use-auth";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const user: User = { id: "1", name: "Alice", token: "t" };

describe("reducer", () => {
	it("logs in and out", () => {
		expect(reducer(null, { type: "LOG_IN", user })).toBe(user);
		expect(reducer(user, { type: "LOG_OUT" })).toBeNull();
	});

	it("ignores an unknown action", () => {
		expect(reducer(user, { type: "NOPE" } as never)).toBe(user);
	});
});

describe("useAuth", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		push.mockClear();
	});

	it("signs in and goes to the inbox", async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ user })));
		vi.stubGlobal("fetch", fetchMock);
		const { result } = renderHook(() => useAuth());
		expect(result.current[0]).toBeNull();

		act(() => result.current[1]({ username: "alice", password: "pw" }));

		await waitFor(() => expect(result.current[0]).toEqual(user));
		expect(push).toHaveBeenCalledWith("/inbox");
		expect(fetchMock).toHaveBeenCalledWith(
			"/authenticate",
			expect.objectContaining({ body: JSON.stringify({ username: "alice", password: "pw" }), method: "POST" })
		);
	});

	it("logs a refused sign-in and stays where it is", async () => {
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		const { result } = renderHook(() => useAuth());

		act(() => result.current[1]({ username: "alice", password: "bad" }));

		await waitFor(() => expect(error).toHaveBeenCalled());
		expect(result.current[0]).toBeNull();
		expect(push).not.toHaveBeenCalled();
	});
});
