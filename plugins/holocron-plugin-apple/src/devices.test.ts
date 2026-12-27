import { describe, expect, it } from "vitest";

import { kindOf, listDevices, parseDevices } from "./devices.js";
import { DEVICECTL, fakeMachine } from "./machine.testing.js";

describe("kindOf", () => {
	it("names each kind of device the way --device does", () => {
		expect(kindOf("iPhone")).toBe("iphone");
		expect(kindOf("iPad")).toBe("ipad");
		expect(kindOf("appleWatch")).toBe("watch");
		expect(kindOf("realityDevice")).toBe("vision");
		expect(kindOf("appleTV")).toBe("tv");
		expect(kindOf("somethingNew")).toBe("somethingnew");
	});
});

describe("parseDevices", () => {
	it("reads the physical devices with their kind, name, version and whether they are connected", () => {
		const devices = parseDevices(DEVICECTL);
		expect(devices.map((d) => [d.name, d.kind, d.connected])).toEqual([
			["Example iPhone", "iphone", true],
			["Example iPad Pro", "ipad", true],
			["Example iPad mini", "ipad", true],
			["Spare iPhone", "iphone", false],
			["Example Vision Pro", "vision", true],
			["Example Watch", "watch", true],
		]);
		expect(devices[0]).toMatchObject({ id: "00000000-0000-4000-8000-0000000000a1", osVersion: "26.2" });
	});

	it("leaves out the simulators of this Mac", () => {
		expect(parseDevices(DEVICECTL).map((d) => d.name)).not.toContain("iPhone 17");
	});

	it("skips an entry that lacks an id, a name or a type, and keeps the rest", () => {
		const json = JSON.stringify({
			result: {
				devices: [
					"nonsense",
					{ identifier: "a", deviceProperties: { name: "No type" }, hardwareProperties: {} },
					{ deviceProperties: { name: "No id" }, hardwareProperties: { deviceType: "iPhone" } },
					{
						identifier: "ok",
						deviceProperties: { name: "Plain" },
						hardwareProperties: { deviceType: "iPad" },
						connectionProperties: {},
					},
				],
			},
		});
		expect(parseDevices(json)).toEqual([{ id: "ok", name: "Plain", kind: "ipad", connected: false }]);
	});

	it("yields none for text that is not what devicectl writes", () => {
		expect(parseDevices("not json")).toEqual([]);
		expect(parseDevices("[]")).toEqual([]);
		expect(parseDevices(JSON.stringify({ result: {} }))).toEqual([]);
		expect(parseDevices(JSON.stringify({ result: { devices: "x" } }))).toEqual([]);
	});
});

describe("listDevices", () => {
	it("asks devicectl for a JSON file in a private folder, reads it and removes the folder", async () => {
		const { ctx, calls, files } = fakeMachine();
		const devices = await listDevices(ctx);
		expect(devices).toHaveLength(6);
		expect(calls.capture).toEqual([
			{
				program: "xcrun",
				args: ["devicectl", "list", "devices", "--json-output", "/tmp/holocron-apple-test/devices.json"],
			},
		]);
		expect(files).toEqual(["mkdtemp holocron-apple-", "remove /tmp/holocron-apple-test"]);
	});

	it("finds none, and still removes the folder, when devicectl fails or its file cannot be read", async () => {
		const failed = fakeMachine({ capture: () => ({ code: 1 }) });
		expect(await listDevices(failed.ctx)).toEqual([]);
		expect(failed.files).toContain("remove /tmp/holocron-apple-test");
		const unreadable = fakeMachine();
		unreadable.ctx.files.read = async () => {
			throw new Error("gone");
		};
		expect(await listDevices(unreadable.ctx)).toEqual([]);
		expect(unreadable.files).toContain("remove /tmp/holocron-apple-test");
	});

	it("asks nothing off a Mac", async () => {
		const { ctx, calls } = fakeMachine({ platform: "linux" });
		expect(await listDevices(ctx)).toEqual([]);
		expect(calls.capture).toEqual([]);
	});
});

describe("parseDevices with properties that are not objects", () => {
	it("falls back to nothing for a property block that is not an object", () => {
		const json = JSON.stringify({
			result: {
				devices: [
					{ identifier: "a", deviceProperties: "x", hardwareProperties: "y", connectionProperties: "z" },
					{
						identifier: "b",
						deviceProperties: { name: "Odd", osVersionNumber: 26 },
						hardwareProperties: { deviceType: "iPhone" },
						connectionProperties: "z",
					},
				],
			},
		});
		expect(parseDevices(json)).toEqual([{ id: "b", name: "Odd", kind: "iphone", connected: false }]);
	});
});
