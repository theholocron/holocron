import type { ProbeContext, ProbeRow } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { fakeMachine, type MachineOptions } from "../machine.testing.js";
import { devicesProbe, parseSimulators } from "./devices.js";

async function run(over: MachineOptions = {}): Promise<ProbeRow[]> {
	const rows: ProbeRow[] = [];
	const probe = devicesProbe(fakeMachine(over).ctx);
	await probe.run({
		dryRun: false,
		say: (row) => rows.push(row),
		write: async () => undefined,
		cleanup: () => {},
		secret: () => {},
	} as ProbeContext);
	return rows;
}

describe("devicesProbe", () => {
	it("is read-only", () => {
		const probe = devicesProbe(fakeMachine().ctx);
		expect(probe.writes).toBe(false);
		expect(probe.summary).toMatch(/Read-only/);
	});

	it("lists the devices, whether each is connected, and the simulators by runtime", async () => {
		const rows = await run();
		expect(rows[0]).toEqual({ status: "heading", label: "Devices" });
		expect(rows[1]).toEqual({
			status: "ok",
			label: "Example iPhone",
			detail: "iphone, 26.2, connected, 00000000-0000-4000-8000-0000000000a1",
		});
		expect(rows.find((row) => row.label === "Spare iPhone")).toMatchObject({ status: "info" });
		expect(rows.find((row) => row.label === "Spare iPhone")?.detail).toContain("not connected");
		const heading = rows.findIndex((row) => row.label === "Simulators");
		expect(rows.slice(heading + 1).map((row) => row.label)).toEqual([
			"watchOS 27.3",
			"visionOS 27.3",
			"iOS 26.2",
			"iOS 18.0",
		]);
		expect(rows.at(-1)?.detail).toBe("iPhone 16 (booted)");
	});

	it("says what to check when no device or simulator is there", async () => {
		const rows = await run({
			devices: JSON.stringify({ result: { devices: [] } }),
			capture: (_program, args) => (args.includes("simctl") ? { code: 1 } : undefined),
		});
		expect(rows.filter((row) => row.label === "none found")).toHaveLength(2);
		expect(rows[1]?.detail).toMatch(/plugged in, unlocked, trusted by this Mac and has Developer Mode on/);
	});

	it("does nothing but say so off a Mac", async () => {
		const rows = await run({ platform: "linux" });
		expect(rows).toEqual([
			{ status: "info", label: "devices", detail: "Xcode only runs on a Mac (this is linux)" },
		]);
	});
});

describe("parseSimulators", () => {
	it("groups the available simulators by runtime, the newest first, and marks the booted one", () => {
		expect(
			parseSimulators(
				JSON.stringify({
					devices: {
						"com.apple.CoreSimulator.SimRuntime.iOS-18-0": [
							{ name: "iPhone 16", state: "Booted" },
							{ name: "Gone", isAvailable: false },
						],
						"com.apple.CoreSimulator.SimRuntime.iOS-18-10": [{ name: "iPhone 17", state: "Shutdown" }],
						"com.apple.CoreSimulator.SimRuntime.tvOS-18-0": [],
					},
				})
			)
		).toEqual([
			{ runtime: "iOS 18.10", names: ["iPhone 17"] },
			{ runtime: "iOS 18.0", names: ["iPhone 16 (booted)"] },
		]);
	});

	it("yields none for text that is not simctl's", () => {
		expect(parseSimulators("not json")).toEqual([]);
		expect(parseSimulators("null")).toEqual([]);
		expect(parseSimulators(JSON.stringify({ devices: { "x.iOS-1": "no" } }))).toEqual([]);
	});
});
