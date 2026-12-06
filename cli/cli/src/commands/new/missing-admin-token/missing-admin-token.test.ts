import { describe, expect, it } from "vitest";

import { missingAdminToken } from "./missing-admin-token.js";

describe("missingAdminToken", () => {
	it("names the variable, the dev and local Environments, the keyring command and the flag", () => {
		const message = missingAdminToken("theholocron/holocron");
		expect(message).toContain("HOLOCRON_ADMIN_TOKEN");
		expect(message).toContain('"theholocron/holocron - dev"');
		expect(message).toContain('"theholocron/holocron - local" overrides it');
		expect(message).toContain("holocron new token github.admin <token>");
		expect(message).toContain("--token");
		expect(message).toContain("nothing was created");
	});

	it("says <org/repo> when the repository it is run from cannot be told", () => {
		expect(missingAdminToken()).toContain('"<org/repo> - dev"');
	});
});
