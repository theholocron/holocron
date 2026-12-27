import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { destinationFor, pickSimulator } from "./destination.js";

/** Shaped like `xcrun simctl list devices available --json`, with invented names and IDs. */
const SIMCTL = readFileSync(new URL("./fixtures/simctl-devices.json", import.meta.url), "utf8");

describe("pickSimulator", () => {
	it("takes the newest runtime and, in it, an available device of the right family", () => {
		expect(pickSimulator(SIMCTL, "ios")).toBe("iPhone 17");
	});

	it("skips an iPad for an iPhone app and an unavailable device", () => {
		expect(pickSimulator(SIMCTL, "ios")).not.toMatch(/iPad|Pro/);
	});

	it("prefers a booted device of the newest runtime that has one", () => {
		const booted = JSON.stringify({
			devices: {
				"com.apple.CoreSimulator.SimRuntime.iOS-18-0": [
					{ name: "iPhone 16", state: "Booted", isAvailable: true },
				],
				"com.apple.CoreSimulator.SimRuntime.iOS-18-1": [
					{ name: "iPhone 16e", state: "Shutdown", isAvailable: true },
					{ name: "iPhone 16", state: "Booted", isAvailable: true },
				],
			},
		});
		expect(pickSimulator(booted, "ios")).toBe("iPhone 16");
	});

	it("sorts runtime versions as numbers, so 18.10 is newer than 18.2", () => {
		const json = JSON.stringify({
			devices: {
				"com.apple.CoreSimulator.SimRuntime.iOS-18-2": [{ name: "iPhone Old", state: "Shutdown" }],
				"com.apple.CoreSimulator.SimRuntime.iOS-18-10": [{ name: "iPhone New", state: "Shutdown" }],
			},
		});
		expect(pickSimulator(json, "ios")).toBe("iPhone New");
	});

	it("finds the vision and watch simulators under their runtime's own name", () => {
		expect(pickSimulator(SIMCTL, "visionos")).toBe("Apple Vision Pro");
		expect(pickSimulator(SIMCTL, "watchos")).toBe("Apple Watch Series 12 (46mm)");
	});

	it("finds none for tvOS here, for macOS, and for text that is not simctl's", () => {
		expect(pickSimulator(SIMCTL, "tvos")).toBeUndefined();
		expect(pickSimulator(SIMCTL, "macos")).toBeUndefined();
		expect(pickSimulator("not json", "ios")).toBeUndefined();
		expect(pickSimulator("null", "ios")).toBeUndefined();
		expect(
			pickSimulator(JSON.stringify({ devices: { "com.apple.CoreSimulator.SimRuntime.iOS-18-0": "x" } }), "ios")
		).toBeUndefined();
	});
});

describe("destinationFor", () => {
	it("builds for this Mac on macOS, whatever simulator is named", () => {
		expect(destinationFor("macos", undefined)).toBe("platform=macOS");
		expect(destinationFor("macos", "iPhone 17")).toBe("platform=macOS");
	});

	it("builds for the platform's generic simulator when none is named, and for the named one otherwise", () => {
		expect(destinationFor("ios", undefined)).toBe("generic/platform=iOS Simulator");
		expect(destinationFor("ios", "iPhone 17")).toBe("platform=iOS Simulator,name=iPhone 17");
		expect(destinationFor("visionos", undefined)).toBe("generic/platform=visionOS Simulator");
		expect(destinationFor("watchos", "Apple Watch Series 12 (46mm)")).toBe(
			"platform=watchOS Simulator,name=Apple Watch Series 12 (46mm)"
		);
		expect(destinationFor("tvos", undefined)).toBe("generic/platform=tvOS Simulator");
	});
});

describe("pickSimulator with runtimes of the same version", () => {
	it("keeps the order it has when two runtime keys name the same version", () => {
		const json = JSON.stringify({
			devices: {
				"com.apple.CoreSimulator.SimRuntime.iOS-18": [{ name: "iPhone A", state: "Shutdown" }],
				"com.apple.CoreSimulator.SimRuntime.iOS-18-0": [{ name: "iPhone B", state: "Shutdown" }],
			},
		});
		expect(pickSimulator(json, "ios")).toBe("iPhone A");
	});

	it("reads a missing part as zero whichever key is the shorter, and a part that is not a number as zero", () => {
		const longFirst = JSON.stringify({
			devices: {
				"com.apple.CoreSimulator.SimRuntime.iOS-18-0": [{ name: "iPhone B", state: "Shutdown" }],
				"com.apple.CoreSimulator.SimRuntime.iOS-18": [{ name: "iPhone A", state: "Shutdown" }],
				"com.apple.CoreSimulator.SimRuntime.iOS-beta": [{ name: "iPhone C", state: "Shutdown" }],
			},
		});
		expect(pickSimulator(longFirst, "ios")).toBe("iPhone B");
	});
});
