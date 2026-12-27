import { join } from "node:path";

import type { NativeDevice } from "@theholocron/cli";

import type { AppleContext } from "./context.js";

/** What `devicectl` calls each kind of device, to the word `--device` takes. */
const KINDS: Record<string, string> = {
	iphone: "iphone",
	ipad: "ipad",
	applewatch: "watch",
	realitydevice: "vision",
	appletv: "tv",
	mac: "mac",
};

/** The kind of a `devicectl` `deviceType`: `iPhone` to `iphone`, `appleWatch` to `watch`, `realityDevice` to `vision`. */
export const kindOf = (deviceType: string): string => KINDS[deviceType.toLowerCase()] ?? deviceType.toLowerCase();

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The physical devices in the JSON `xcrun devicectl list devices --json-output <file>` writes. The list also holds the
 * simulators of this Mac (`reality: "simulated"`); a simulator is not a device to install on, so it is left out. A device
 * is `connected` when its tunnel is. Anything that is not what `devicectl` writes yields no devices.
 *
 * @param json - The file's text.
 */
export function parseDevices(json: string): NativeDevice[] {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return [];
	}
	const list = isObject(parsed) && isObject(parsed["result"]) ? parsed["result"]["devices"] : undefined;
	if (!Array.isArray(list)) return [];
	const devices: NativeDevice[] = [];
	for (const entry of list as unknown[]) {
		if (!isObject(entry)) continue;
		const hardware = isObject(entry["hardwareProperties"]) ? entry["hardwareProperties"] : {};
		const device = isObject(entry["deviceProperties"]) ? entry["deviceProperties"] : {};
		const connection = isObject(entry["connectionProperties"]) ? entry["connectionProperties"] : {};
		if (hardware["reality"] === "simulated") continue;
		const id = entry["identifier"];
		const name = device["name"];
		const deviceType = hardware["deviceType"];
		if (typeof id !== "string" || typeof name !== "string" || typeof deviceType !== "string") continue;
		devices.push({
			id,
			name,
			kind: kindOf(deviceType),
			connected: connection["tunnelState"] === "connected",
			...(typeof device["osVersionNumber"] === "string" ? { osVersion: device["osVersionNumber"] } : {}),
		});
	}
	return devices;
}

/**
 * Lists the physical devices this Mac can see. `devicectl` writes JSON to a file, not to the output (its printed table is
 * for people and changes), so the file goes in a folder only the user can read and is removed afterwards, also when the
 * read fails. Read-only: it installs and opens nothing.
 *
 * @param ctx - The machine.
 */
export async function listDevices(ctx: AppleContext): Promise<NativeDevice[]> {
	if (ctx.platform !== "darwin") return [];
	const dir = await ctx.files.makeTempDir("holocron-apple-");
	try {
		const file = join(dir, "devices.json");
		const listed = await ctx.runner.capture("xcrun", ["devicectl", "list", "devices", "--json-output", file]);
		if (listed.code !== 0) return [];
		return parseDevices(await ctx.files.read(file));
	} catch {
		return [];
	} finally {
		await ctx.files.remove(dir);
	}
}
