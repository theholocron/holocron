import { describe, expect, it, vi } from "vitest";

import type { ScreenshotJob } from "../screenshot-jobs/index.js";
import { captureScreenshots } from "./capture-screenshots.js";
import type { ScreenshotDriver, ScreenshotSession } from "./capture-screenshots.type.js";

const job = (over: Partial<ScreenshotJob> = {}): ScreenshotJob => ({
	app: "web",
	file: "a/login.screenshot.png",
	path: "/login",
	url: "http://localhost:3000/login",
	auth: false,
	redacts: false,
	viewport: { width: 1280, height: 800 },
	baseUrl: "http://localhost:3000",
	signInPath: "/login",
	user: "user_1",
	...over,
});

function fakeDriver(over: Partial<ScreenshotSession> = {}) {
	const visited: string[] = [];
	const session: ScreenshotSession = {
		goto: vi.fn(async (url: string) => {
			visited.push(url);
		}),
		waitForPathChange: vi.fn(async () => true),
		redactedCount: vi.fn(async () => 2),
		screenshot: vi.fn(async () => new Uint8Array([1, 2, 3])),
		close: vi.fn(async () => {}),
		...over,
	};
	const driver: ScreenshotDriver = { open: vi.fn(async () => session), close: vi.fn(async () => {}) };
	return { driver, session, visited };
}

const auth = (over: Record<string, unknown> = {}) => ({
	providerName: "clerk",
	createSignInToken: vi.fn(async () => ({ id: "sit_1", token: "ticket secret", queryParam: "__clerk_ticket" })),
	revokeSignInToken: vi.fn(async () => {}),
	...over,
});

describe("captureScreenshots", () => {
	it("captures a public page and reports its picture and redaction count", async () => {
		const { driver, visited } = fakeDriver();
		const [result] = await captureScreenshots({ jobs: [job()], driver });
		expect(result).toMatchObject({ status: "ok", redacted: 2 });
		expect(visited).toEqual(["http://localhost:3000/login"]);
		expect(driver.open).toHaveBeenCalledWith({ width: 1280, height: 800 });
	});

	it("opens one session per app and closes each", async () => {
		const { driver, session } = fakeDriver();
		await captureScreenshots({
			jobs: [job(), job({ file: "a/b.screenshot.png" }), job({ app: "admin", file: "c/d.screenshot.png" })],
			driver,
		});
		expect(driver.open).toHaveBeenCalledTimes(2);
		expect(session.close).toHaveBeenCalledTimes(2);
	});

	it("signs in once for an app, redeems the ticket by query parameter and revokes it", async () => {
		const { driver, visited } = fakeDriver();
		const provider = auth();
		const jobs = [
			job({ auth: true, file: "a/one.screenshot.png", url: "http://localhost:3000/one" }),
			job({ auth: true, file: "a/two.screenshot.png", url: "http://localhost:3000/two" }),
		];
		const results = await captureScreenshots({ jobs, driver, auth: provider });
		expect(results.map((r) => r.status)).toEqual(["ok", "ok"]);
		expect(provider.createSignInToken).toHaveBeenCalledExactlyOnceWith({ userId: "user_1", expiresInSeconds: 120 });
		expect(visited[0]).toBe("http://localhost:3000/login?__clerk_ticket=ticket%20secret");
		expect(visited.slice(1)).toEqual(["http://localhost:3000/one", "http://localhost:3000/two"]);
		expect(provider.revokeSignInToken).toHaveBeenCalledWith("sit_1");
	});

	it("fails a signed-in page when there is no provider that makes a ticket, but still captures a public one", async () => {
		const { driver } = fakeDriver();
		const results = await captureScreenshots({
			jobs: [job({ auth: true }), job({ file: "a/public.screenshot.png" })],
			driver,
			auth: auth({ createSignInToken: undefined }),
		});
		expect(results[0]).toMatchObject({ status: "fail", message: expect.stringMatching(/no `auth` provider/) });
		expect(results[1]!.status).toBe("ok");
	});

	it("fails a signed-in page when the app names no test user", async () => {
		const { driver } = fakeDriver();
		const noUser = { ...job({ auth: true }) } as Partial<ScreenshotJob>;
		delete noUser.user;
		const [result] = await captureScreenshots({ jobs: [noUser as ScreenshotJob], driver, auth: auth() });
		expect(result).toMatchObject({ status: "fail", message: expect.stringMatching(/names no test user/) });
	});

	it("fails every signed-in page of an app when the ticket is not accepted, never printing the ticket", async () => {
		const { driver } = fakeDriver({ waitForPathChange: vi.fn(async () => false) });
		const provider = auth();
		const results = await captureScreenshots({
			jobs: [job({ auth: true }), job({ auth: true, file: "a/two.screenshot.png" })],
			driver,
			auth: provider,
			signInTimeoutMs: 5,
		});
		for (const result of results) {
			expect(result).toMatchObject({
				status: "fail",
				message: expect.stringMatching(/did not accept the clerk ticket/),
			});
			expect(JSON.stringify(result)).not.toContain("ticket secret");
		}
		expect(provider.createSignInToken).toHaveBeenCalledOnce();
		expect(provider.revokeSignInToken).toHaveBeenCalledOnce();
	});

	it("reports a ticket that cannot be made, once, and a revoke that fails is ignored", async () => {
		const { driver } = fakeDriver();
		const broken = auth({
			createSignInToken: vi.fn(async () => {
				throw new Error("401 invalid key");
			}),
		});
		const results = await captureScreenshots({
			jobs: [job({ auth: true }), job({ auth: true, file: "a/two.screenshot.png" })],
			driver,
			auth: broken,
		});
		expect(results.map((r) => r.status)).toEqual(["fail", "fail"]);
		expect(broken.createSignInToken).toHaveBeenCalledOnce();

		const sloppy = auth({
			revokeSignInToken: vi.fn(async () => {
				throw new Error("gone");
			}),
		});
		const [ok] = await captureScreenshots({ jobs: [job({ auth: true })], driver, auth: sloppy });
		expect(ok!.status).toBe("ok");
	});

	it("works with a provider that has no revoke method", async () => {
		const { driver } = fakeDriver();
		const [result] = await captureScreenshots({
			jobs: [job({ auth: true })],
			driver,
			auth: auth({ revokeSignInToken: undefined }),
		});
		expect(result!.status).toBe("ok");
	});

	it("fails a page that must be redacted and has no marked element", async () => {
		const { driver } = fakeDriver({ redactedCount: vi.fn(async () => 0) });
		const [result] = await captureScreenshots({ jobs: [job({ redacts: true })], driver });
		expect(result).toMatchObject({ status: "fail", message: expect.stringMatching(/data-redacted/) });
	});

	it("turns a page that throws into a fail result and goes on with the next", async () => {
		let calls = 0;
		const { driver } = fakeDriver({
			goto: vi.fn(async () => {
				if (++calls === 1) throw new Error("net::ERR_CONNECTION_REFUSED");
			}),
		});
		const results = await captureScreenshots({ jobs: [job(), job({ file: "a/two.screenshot.png" })], driver });
		expect(results[0]).toMatchObject({ status: "fail", message: "net::ERR_CONNECTION_REFUSED" });
		expect(results[1]!.status).toBe("ok");
	});
});
