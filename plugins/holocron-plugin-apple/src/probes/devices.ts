import type { Probe } from "@theholocron/cli";

import type { AppleContext } from "../context.js";
import { listDevices } from "../devices.js";

/** One simulator as `xcrun simctl list devices available --json` writes it. */
interface Simulator {
	readonly name?: unknown;
	readonly state?: unknown;
	readonly isAvailable?: unknown;
}

/** `com.apple.CoreSimulator.SimRuntime.iOS-26-2` to `iOS 26.2`, and `xrOS` to `visionOS`. */
function runtimeLabel(key: string): string {
	const [os = key, ...version] = (key.split(".").pop() ?? key).split("-");
	return `${os === "xrOS" ? "visionOS" : os} ${version.join(".")}`.trim();
}

/**
 * The simulators in `simctl`'s JSON, grouped by runtime (`iOS 26.2`), the newest first. Text that is not what `simctl`
 * writes yields none.
 *
 * @param json - What `simctl` printed.
 */
export function parseSimulators(json: string): { runtime: string; names: string[] }[] {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return [];
	}
	const devices = (parsed as { devices?: Record<string, unknown> } | null)?.devices;
	if (typeof devices !== "object" || devices === null) return [];
	return Object.entries(devices)
		.map(([key, list]) => ({
			runtime: runtimeLabel(key),
			names: (Array.isArray(list) ? (list as Simulator[]) : [])
				.filter((device) => typeof device.name === "string" && device.isAvailable !== false)
				.map((device) => `${device.name as string}${device.state === "Booted" ? " (booted)" : ""}`),
		}))
		.filter((group) => group.names.length > 0)
		.sort((a, b) => b.runtime.localeCompare(a.runtime, undefined, { numeric: true }));
}

/**
 * `holocron probe apple devices`: the devices and the simulators this Mac can see, so a person can pick the name or the
 * kind `--device` takes. Read-only: it lists, and installs and opens nothing.
 *
 * @param ctx - The machine.
 */
export function devicesProbe(ctx: AppleContext): Probe {
	return {
		summary: "List the devices and simulators this Mac can see, for `--device`. Read-only.",
		writes: false,
		async run(probe) {
			if (ctx.platform !== "darwin") {
				probe.say({
					status: "info",
					label: "devices",
					detail: `Xcode only runs on a Mac (this is ${ctx.platform})`,
				});
				return;
			}
			probe.say({ status: "heading", label: "Devices" });
			const devices = await listDevices(ctx);
			if (devices.length === 0) {
				probe.say({
					status: "info",
					label: "none found",
					detail: "check that it is plugged in, unlocked, trusted by this Mac and has Developer Mode on",
				});
			}
			for (const device of devices) {
				probe.say({
					status: device.connected ? "ok" : "info",
					label: device.name,
					detail: [device.kind, device.osVersion, device.connected ? "connected" : "not connected", device.id]
						.filter(Boolean)
						.join(", "),
				});
			}
			probe.say({ status: "heading", label: "Simulators" });
			const listed = await ctx.runner.capture("xcrun", ["simctl", "list", "devices", "available", "--json"]);
			const groups = listed.code === 0 ? parseSimulators(listed.stdout) : [];
			if (groups.length === 0) probe.say({ status: "info", label: "none found" });
			for (const group of groups)
				probe.say({ status: "info", label: group.runtime, detail: group.names.join(", ") });
		},
	};
}
