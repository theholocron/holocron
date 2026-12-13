import { describe, expect, it } from "vitest";

import { resolveIconTokens } from "./tamagui-icon.utils";

const source = {
	color: (name: string) => (name === "color10" ? "#123456" : undefined),
	size: (name: string) => (name === "4" ? 20 : undefined),
};

describe("resolveIconTokens", () => {
	it("resolves tokens through the source", () => {
		expect(resolveIconTokens({ color: "$color10", size: "$4" }, source)).toEqual({ color: "#123456", size: 20 });
	});

	it("passes values that are no token through", () => {
		expect(resolveIconTokens({ color: "red", size: 24 }, source)).toEqual({ color: "red", size: 24 });
		expect(resolveIconTokens({ color: "$", size: "2em" }, source)).toEqual({ color: "$", size: "2em" });
	});

	it("gives undefined for an unknown token and for no value", () => {
		expect(resolveIconTokens({ color: "$nope", size: "$nope" }, source)).toEqual({
			color: undefined,
			size: undefined,
		});
		expect(resolveIconTokens({}, source)).toEqual({ color: undefined, size: undefined });
	});
});
