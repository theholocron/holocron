import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { codecovWhoami } from "./whoami.js";

const noKeyring = () => null;
const base = { owner: "o", repo: "r", keyring: noKeyring };
const run = (opts: Parameters<typeof codecovWhoami>[0]) => codecovWhoami(opts)({ dryRun: false } as never);

describe("codecovWhoami", () => {
	it("describes the API token through the repository read (private repository)", async () => {
		const stub = stubFetch([{ status: 200, body: { name: "r", private: true } }]);
		const rows = await run({ ...base, env: { HOLOCRON_CODECOV_API_TOKEN: "secret-api" }, fetch: stub.fetch });
		expect(rows[0]).toMatchObject({ id: "codecov:whoami:identity", status: "ok" });
		expect(rows[0]?.detail).toMatch(/private repository o\/r/);
		expect(rows.map((r) => r.id)).toContain("codecov:whoami:permissions");
		expect(JSON.stringify(rows)).not.toContain("secret-api");
	});

	it("says a public repository does not prove the token", async () => {
		const stub = stubFetch([{ status: 200, body: { name: "r" } }]);
		const rows = await run({ ...base, env: { HOLOCRON_CODECOV_API_TOKEN: "a" }, fetch: stub.fetch });
		expect(rows[0]?.detail).toMatch(/does not prove the token/);
	});

	it("fails the identity row when Codecov refuses the token", async () => {
		const stub = stubFetch([{ status: 401, body: {} }]);
		const rows = await run({ ...base, env: { HOLOCRON_CODECOV_API_TOKEN: "a" }, fetch: stub.fetch });
		expect(rows[0]).toMatchObject({ status: "fail" });
		expect(rows[0]?.problems[0]).toMatch(/401/);
	});

	it("reports a failure that has no status", async () => {
		const rows = await run({
			...base,
			env: { HOLOCRON_CODECOV_API_TOKEN: "a" },
			fetch: (() => Promise.reject(new Error("down"))) as never,
		});
		expect(rows[0]).toMatchObject({ status: "fail" });
	});

	it("fails when no repository is named", async () => {
		const rows = await run({ env: { HOLOCRON_CODECOV_API_TOKEN: "a" }, keyring: noKeyring });
		expect(rows[0]?.problems[0]).toMatch(/no repository/);
	});

	it("says plainly that only the upload token is held, without failing", async () => {
		const rows = await run({ ...base, env: { HOLOCRON_CODECOV_UPLOAD_TOKEN: "up-secret" } });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "codecov:whoami:token", status: "skip" });
		expect(rows[0]?.detail).toMatch(/probe codecov token --environment ci/);
		expect(JSON.stringify(rows)).not.toContain("up-secret");
	});

	it("fails with how to set a token when none is held", async () => {
		const rows = await run({ ...base, env: {} });
		expect(rows[0]).toMatchObject({ id: "codecov:whoami:token", status: "fail" });
		expect(rows[0]?.detail).toMatch(/HOLOCRON_CODECOV_API_TOKEN/);
	});

	it("rethrows an error that is not about a missing token", async () => {
		const keyring = () => {
			throw new TypeError("boom");
		};
		await expect(run({ ...base, keyring, env: {} })).rejects.toThrow("boom");
	});
});
