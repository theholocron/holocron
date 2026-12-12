import { renderHook } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";

import { Storage, useStorage } from "../../src/";
import { useSignedOut } from "./use-signed-out";

const wrapper = ({ children }: React.PropsWithChildren) => (
	<Storage.Provider conf={{ id: "signed-out-hook", name: "Signed out" }}>{children}</Storage.Provider>
);

describe("useSignedOut", () => {
	it("records that nobody is signed in", () => {
		const { result } = renderHook(
			() => {
				useSignedOut();
				return useStorage();
			},
			{ wrapper }
		);

		expect(result.current.getFrom("user.isLoggedIn")).toBe(false);
	});
});
