import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InboxPage } from "./inbox";

const push = vi.fn();
const useAuth = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../inbox/auth/", () => ({ useAuth: () => useAuth() }));
// The page around the inbox is covered by its own stories; here only the redirect is under test.
vi.mock("../../src/", () => ({
	Bootstrap: ({ children }: React.PropsWithChildren) => <div data-testid="bootstrap">{children}</div>,
}));
vi.mock("../../src/loading/loading.mock", () => ({ Loader: () => null }));
vi.mock("./box", () => ({ Inbox: () => <p>The inbox</p> }));

describe("InboxPage", () => {
	afterEach(() => {
		push.mockClear();
		useAuth.mockReset();
	});

	it("renders the inbox and stays put for a signed-in user", () => {
		useAuth.mockReturnValue([{ id: "1", name: "Alice", token: "t" }, vi.fn()]);

		render(<InboxPage />);

		expect(screen.getByText("The inbox")).toBeInTheDocument();
		expect(push).not.toHaveBeenCalled();
	});

	it("sends a visitor with no token to the login page", () => {
		useAuth.mockReturnValue([{ id: "1", name: "Alice" }, vi.fn()]);

		render(<InboxPage />);

		expect(push).toHaveBeenCalledWith("/login");
	});

	it("sends a visitor who is not signed in to the login page", () => {
		useAuth.mockReturnValue([null, vi.fn()]);

		render(<InboxPage />);

		expect(push).toHaveBeenCalledWith("/login");
	});
});
