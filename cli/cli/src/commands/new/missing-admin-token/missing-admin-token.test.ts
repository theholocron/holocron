import { describe, expect, it } from "vitest";

import { missingAdminToken } from "./missing-admin-token.js";

describe("missingAdminToken", () => {
	it("names the variable, the Environment, the keyring command and the flag", () => {
		const message = missingAdminToken("theholocron/my-tool");
		expect(message).toContain("HOLOCRON_ADMIN_TOKEN");
		expect(message).toContain('"theholocron/my-tool - local"');
		expect(message).toContain("holocron new token github.admin <token>");
		expect(message).toContain("--token");
		expect(message).toContain("nothing was created");
	});
});
