import type { NativeDevice } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { chooseDevice } from "./choose-device.js";

const device = (name: string, kind: string, connected = true): NativeDevice => ({
	id: `id-${name.toLowerCase().replaceAll(" ", "-")}`,
	name,
	kind,
	connected,
});

const PHONE = device("Example iPhone", "iphone");
const PRO = device("Example iPad Pro", "ipad");
const MINI = device("Example iPad mini", "ipad");
const SPARE = device("Spare iPhone", "iphone", false);
const VISION = device("Example Vision Pro", "vision");
const ALL = [PHONE, PRO, MINI, SPARE, VISION];

const message = (choice: ReturnType<typeof chooseDevice>) =>
	choice.kind === "none" ? choice.message : `not none: ${choice.kind}`;

describe("chooseDevice", () => {
	it("takes the only connected device that fits the app", () => {
		expect(chooseDevice([PHONE, SPARE, VISION], "ios", undefined)).toEqual({ kind: "one", device: PHONE });
		expect(chooseDevice(ALL, "visionos", undefined)).toEqual({ kind: "one", device: VISION });
	});

	it("leaves a choice among several to a person", () => {
		const choice = chooseDevice(ALL, "ios", undefined);
		expect(choice).toEqual({ kind: "many", devices: [PHONE, PRO, MINI] });
	});

	it("matches a kind, a name in any case, or an id", () => {
		expect(chooseDevice(ALL, "ios", "iphone")).toEqual({ kind: "one", device: PHONE });
		expect(chooseDevice(ALL, "ios", "ipad")).toEqual({ kind: "many", devices: [PRO, MINI] });
		expect(chooseDevice(ALL, "ios", "EXAMPLE IPAD PRO")).toEqual({ kind: "one", device: PRO });
		expect(chooseDevice(ALL, "ios", MINI.id)).toEqual({ kind: "one", device: MINI });
		expect(chooseDevice(ALL, "ios", "  iphone ")).toEqual({ kind: "one", device: PHONE });
	});

	it("treats an empty value as none given", () => {
		expect(chooseDevice([PHONE], "ios", "")).toEqual({ kind: "one", device: PHONE });
	});

	it("says what to check when there is no device at all", () => {
		expect(message(chooseDevice([], "ios", undefined))).toBe(
			"no device found. Check that it is plugged in, unlocked, trusted by this Mac and has Developer Mode on."
		);
	});

	it("names the devices seen when nothing matches", () => {
		expect(message(chooseDevice(ALL, "ios", "watch"))).toBe(
			'no device matches "watch". Devices seen: Example iPhone (iphone), Example iPad Pro (ipad), Example iPad mini (ipad), Spare iPhone (iphone), Example Vision Pro (vision)'
		);
	});

	it("refuses a device that cannot run the app", () => {
		expect(message(chooseDevice(ALL, "ios", "vision"))).toBe(
			'"vision" (Example Vision Pro (vision)) cannot run a ios app'
		);
		expect(message(chooseDevice([VISION], "ios", undefined))).toMatch(/^the devices seen .* cannot run a ios app$/);
		expect(message(chooseDevice([PHONE], "macos", undefined))).toMatch(/cannot run a macos app/);
	});

	it("says a device that is not connected is not, and what to check", () => {
		expect(message(chooseDevice(ALL, "ios", "spare iphone"))).toBe(
			"Spare iPhone (iphone) is not connected. Check that it is plugged in, unlocked, trusted by this Mac and has Developer Mode on."
		);
		expect(message(chooseDevice([SPARE, device("Other iPhone", "iphone", false)], "ios", undefined))).toMatch(
			/are not connected/
		);
	});
});
