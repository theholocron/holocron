import type { NativeApp } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { checkApps } from "./check.js";
import { fakeMachine, type MachineOptions } from "./machine.testing.js";

const BLOCK = { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" };

const app = (options: Record<string, unknown> = {}, name = "ios"): NativeApp => ({
	name,
	dir: `/repo/apps/${name}`,
	repoRoot: "/repo",
	options: { ...BLOCK, ...options },
});

/** The answers of a Mac where everything is in place. */
const HEALTHY = (program: string, args: readonly string[]) => {
	if (program === "xcodebuild" && args[0] === "-version") return { stdout: "Xcode 26.2\nBuild version 17C52\n" };
	if (program === "xcodegen") return { stdout: "2.44.1\n" };
	if (program === "security")
		return { stdout: '  1) ABCDEF "Apple Development: Example"\n     1 valid identities found\n' };
	return undefined;
};

async function rows(apps: NativeApp[], over: MachineOptions = {}) {
	const { ctx } = fakeMachine({ capture: HEALTHY, ...over });
	return checkApps(ctx, apps);
}

const byId = (list: Awaited<ReturnType<typeof rows>>, id: string) => list.find((row) => row.id === id);

describe("checkApps", () => {
	it("passes every row on a Mac where everything is in place", async () => {
		const list = await rows([app({ generate: ["xcodegen", "generate"], requires: [{ path: "Artwork" }] })]);
		expect(list.map((row) => [row.id, row.status])).toEqual([
			["xcode", "ok"],
			["license", "ok"],
			["xcodegen", "ok"],
			["simulator:ios", "ok"],
			["requires:ios", "ok"],
			["signing", "ok"],
			["app-store-connect", "ok"],
			["app:ios", "ok"],
			["platform:ios", "ok"],
		]);
		expect(byId(list, "xcode")?.detail).toBe("Xcode 26.2");
		expect(byId(list, "simulator:ios")?.detail).toBe("iPhone 17 is available for ios");
		expect(byId(list, "signing")?.detail).toBe("1 signing identity found");
	});

	it("is one skipped row, and not a failure, off a Mac", async () => {
		const list = await rows([app()], { platform: "linux" });
		expect(list).toEqual([
			{
				id: "xcode",
				status: "skip",
				detail: "Xcode only runs on a Mac (this is linux), so nothing here was checked",
			},
		]);
	});

	it("fails when Xcode does not answer, and when its license is not accepted", async () => {
		const missing = await rows([app()], {
			capture: (program, args) =>
				program === "xcodebuild" && args[0] === "-version" ? { code: 1 } : HEALTHY(program, args),
		});
		expect(byId(missing, "xcode")).toMatchObject({ status: "fail" });
		expect(byId(missing, "xcode")?.problems?.[0]).toMatch(/Install Xcode/);
		expect(byId(missing, "license")).toBeUndefined();
		const license = await rows([app()], {
			capture: (program, args) => (args[0] === "-license" ? { code: 1 } : HEALTHY(program, args)),
		});
		expect(byId(license, "license")).toMatchObject({
			status: "fail",
			problems: ["Run `sudo xcodebuild -license` and accept it"],
		});
	});

	it("asks for xcodegen only when an app generates its project with it", async () => {
		const none = await rows([app()]);
		expect(byId(none, "xcodegen")).toBeUndefined();
		const missing = await rows([app({ generate: ["xcodegen", "generate"] })], {
			capture: (program, args) => (program === "xcodegen" ? { code: 127 } : HEALTHY(program, args)),
		});
		expect(byId(missing, "xcodegen")).toMatchObject({ status: "fail", problems: ["Run `brew install xcodegen`"] });
	});

	it("checks a simulator for each platform that has one, and none for macOS", async () => {
		const list = await rows([
			app({}, "ios"),
			app({ platform: "macos" }, "macos"),
			app({ platform: "visionos" }, "vision"),
		]);
		expect(list.filter((row) => row.id.startsWith("simulator")).map((row) => row.id)).toEqual([
			"simulator:ios",
			"simulator:visionos",
		]);
		const none = await rows([app({ platform: "tvos" })]);
		expect(byId(none, "simulator:tvos")).toMatchObject({
			status: "fail",
			detail: "no tvos simulator is available",
		});
	});

	it("fails a named simulator that is not installed, and a simulator list that cannot be read", async () => {
		const named = await rows([app({ simulator: "iPhone 99" })]);
		expect(byId(named, "simulator:ios")).toMatchObject({
			status: "fail",
			detail: 'no ios simulator named "iPhone 99" is available',
		});
		const present = await rows([app({ simulator: "iPhone 17" })]);
		expect(byId(present, "simulator:ios")?.status).toBe("ok");
		const broken = await rows([app({ simulator: "iPhone 17" })], {
			capture: (program, args) => (args.includes("simctl") ? { code: 1 } : HEALTHY(program, args)),
		});
		expect(byId(broken, "simulator:ios")?.status).toBe("fail");
	});

	it("reports each required file, with its hint when it is missing", async () => {
		const list = await rows(
			[
				app({
					requires: [
						{ path: "Artwork/Icons.xcassets", hint: "Copy it from the design folder." },
						{ path: "Here" },
					],
				}),
			],
			{ exists: (path) => path.endsWith("Here") }
		);
		const required = list.filter((row) => row.id === "requires:ios");
		expect(required).toEqual([
			{
				id: "requires:ios",
				status: "fail",
				detail: "Artwork/Icons.xcassets is missing",
				problems: ["Copy it from the design folder."],
			},
			{ id: "requires:ios", status: "ok", detail: "Here is there" },
		]);
		const bare = await rows([app({ requires: [{ path: "A" }] })], { exists: () => false });
		expect(byId(bare, "requires:ios")).toEqual({ id: "requires:ios", status: "fail", detail: "A is missing" });
	});

	it("fails when there is no signing identity", async () => {
		const list = await rows([app()], {
			capture: (program, args) =>
				program === "security" ? { stdout: "     0 valid identities found\n" } : HEALTHY(program, args),
		});
		expect(byId(list, "signing")).toMatchObject({ status: "fail", detail: "no signing identity found" });
		const many = await rows([app()], {
			capture: (program, args) =>
				program === "security" ? { stdout: "     3 valid identities found\n" } : HEALTHY(program, args),
		});
		expect(byId(many, "signing")?.detail).toBe("3 signing identities found");
	});

	it("fails the app whose config is wrong, by name, and still checks the rest", async () => {
		const list = await rows([app({ scheme: "" }, "broken"), app()]);
		expect(list[0]).toMatchObject({ id: "config:broken", status: "fail" });
		expect(list[0]?.detail).toMatch(/apps\[broken\]\.apple\.scheme/);
		expect(byId(list, "xcode")?.status).toBe("ok");
	});

	it("lets a programming error through", async () => {
		const { ctx } = fakeMachine();
		const broken = {
			name: "x",
			dir: "/x",
			repoRoot: "/x",
			get options(): never {
				throw new TypeError("boom");
			},
		};
		await expect(checkApps(ctx, [broken as unknown as NativeApp])).rejects.toThrow("boom");
	});
});

describe("checkApps when Xcode prints nothing", () => {
	it("still passes the row, with a plain detail", async () => {
		const list = await rows([app()], {
			capture: (program, args) =>
				program === "xcodebuild" && args[0] === "-version" ? { stdout: "" } : HEALTHY(program, args),
		});
		expect(byId(list, "xcode")).toMatchObject({ status: "ok", detail: "Xcode is installed" });
	});
});

describe("checkApps for a Mac app only", () => {
	it("asks for no simulator when no app has one", async () => {
		const list = await rows([app({ platform: "macos" })]);
		expect(list.some((row) => row.id.startsWith("simulator"))).toBe(false);
	});
});

describe("checkApps and App Store Connect", () => {
	const ascRows = (list: Awaited<ReturnType<typeof rows>>) =>
		list.filter((row) => ["app-store-connect", "app:ios", "platform:ios"].includes(row.id));

	it("skips the rows that need the key, in one row that names what is not set, when there is none", async () => {
		const list = await rows([app()], { asc: { key: false } });
		expect(ascRows(list)).toEqual([
			{
				id: "app-store-connect",
				status: "skip",
				detail: "no App Store Connect key is set (HOLOCRON_APP_STORE_CONNECT_KEY_ID, HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY), so the rows that need one were skipped",
			},
		]);
		expect(byId(list, "xcode")?.status).toBe("ok");
	});

	it("fails the key, with what Apple said, when the first call is refused, and names no secret", async () => {
		const list = await rows([app()], {
			asc: { fails: "App Store Connect → 401: Authentication credentials are missing or invalid." },
		});
		const row = byId(list, "app-store-connect");
		expect(row).toMatchObject({ status: "fail" });
		expect(row?.detail).toContain("401");
		expect(JSON.stringify(list)).not.toContain("SECRET-KEY-TEXT");
	});

	it("fails an app the team does not have, and an app that lacks the platform the config declares", async () => {
		const none = await rows([app()], { asc: { app: null } });
		expect(byId(none, "app:ios")).toMatchObject({
			status: "fail",
			detail: "App Store Connect has no app for com.example.app",
		});
		expect(byId(none, "platform:ios")).toBeUndefined();
		const wrong = await rows([app()], { asc: { platforms: ["MAC_OS"] } });
		expect(byId(wrong, "platform:ios")).toMatchObject({
			status: "fail",
			detail: "the app has no IOS version (it has MAC_OS)",
		});
		const empty = await rows([app()], { asc: { platforms: [] } });
		expect(byId(empty, "platform:ios")?.detail).toContain("it has none");
	});

	it("asks for no platform of an app whose platform has none in App Store Connect, and checks a second app too", async () => {
		const list = await rows([app({}, "ios"), app({ platform: "watchos" }, "watch")]);
		expect(byId(list, "app:watch")?.status).toBe("ok");
		expect(byId(list, "platform:watch")).toBeUndefined();
	});

	it("asks nothing of App Store Connect for a repository with no app", async () => {
		const { ctx, asc } = fakeMachine({ capture: HEALTHY });
		await checkApps(ctx, []);
		expect(asc.calls).toEqual([]);
	});
});

describe("checkApps and the App Store Connect rows, the rarer paths", () => {
	it("reports a refusal that is only text", async () => {
		const machine = fakeMachine({ capture: HEALTHY });
		const ctx = {
			...machine.ctx,
			asc: {
				...machine.ctx.asc,
				client: async () =>
					({
						apps: {
							findByBundleId: async (): Promise<never> => {
								throw "refused";
							},
						},
					}) as never,
			},
		};
		const list = await checkApps(ctx, [app()]);
		expect(byId(list, "app-store-connect")?.detail).toContain("could not be reached: refused");
	});

	it("lets a failure of a later app reach the caller: the key had already worked", async () => {
		const machine = fakeMachine({ capture: HEALTHY });
		const real = machine.ctx.asc.client;
		let calls = 0;
		const client = async (credentials: Parameters<typeof real>[0]) => {
			const client = await real(credentials);
			return {
				...client,
				apps: {
					findByBundleId: async (id: string) => {
						if (calls++ > 0) throw new Error("network went away");
						return client.apps.findByBundleId(id);
					},
				},
			} as typeof client;
		};
		const ctx = { ...machine.ctx, asc: { ...machine.ctx.asc, client } };
		await expect(checkApps(ctx, [app({}, "ios"), app({}, "ipad")])).rejects.toThrow("network went away");
	});

	it("names an app by its id when Apple gives it no name", async () => {
		const list = await rows([app()], { asc: { app: { id: "100", name: "", bundleId: "com.example.app" } } });
		expect(byId(list, "app:ios")?.detail).toBe("com.example.app exists as 100");
	});
});
