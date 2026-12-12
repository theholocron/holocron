import { describe, expect, it } from "vitest";

import { makeQueueExec, ok } from "../publish.fixtures.js";
import { resolveSyncTrustRepo } from "./resolve-sync-trust-repo.js";

describe("resolveSyncTrustRepo", () => {
	it("is the owner and repo of the working directory's git remote", async () => {
		const { exec, calls } = makeQueueExec([ok("git@github.com:theholocron/components.git\n")]);

		await expect(resolveSyncTrustRepo("/work/components", exec)).resolves.toBe("theholocron/components");
		expect(calls[0]?.cmd).toBe("git");
	});

	it("reads an https remote the same way", async () => {
		const { exec } = makeQueueExec([ok("https://github.com/theholocron/clients.git\n")]);

		await expect(resolveSyncTrustRepo("/work/clients", exec)).resolves.toBe("theholocron/clients");
	});

	it("is undefined when git cannot say, rather than a guess", async () => {
		const { exec } = makeQueueExec([{ exitCode: 128, stdout: "", stderr: "fatal: not a git repository" }]);

		await expect(resolveSyncTrustRepo("/tmp/not-a-repo", exec)).resolves.toBeUndefined();
	});
});
