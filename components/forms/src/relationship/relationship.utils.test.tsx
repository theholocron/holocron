import { describe, expect, it } from "vitest";

import { toRelationshipField } from "./relationship.utils";

describe("toRelationshipField", () => {
	it("maps the name paths to the relationship's fields", () => {
		expect(toRelationshipField("name.first")).toBe("firstName");
		expect(toRelationshipField("name.last")).toBe("lastName");
	});
});
