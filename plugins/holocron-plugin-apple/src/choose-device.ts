import type { NativeDevice } from "@theholocron/cli";

import type { ApplePlatform } from "./apple-app.js";

/** The kinds of device each platform's apps run on. A Mac app installs on this Mac and has no device. */
const FITS: Record<ApplePlatform, readonly string[]> = {
	ios: ["iphone", "ipad"],
	macos: [],
	visionos: ["vision"],
	watchos: ["watch"],
	tvos: ["tv"],
};

/** What to do about the devices there are. */
export type DeviceChoice =
	| { readonly kind: "one"; readonly device: NativeDevice }
	| { readonly kind: "many"; readonly devices: readonly NativeDevice[] }
	| { readonly kind: "none"; readonly message: string };

const CHECK = "Check that it is plugged in, unlocked, trusted by this Mac and has Developer Mode on.";

const names = (devices: readonly NativeDevice[]): string => devices.map((d) => `${d.name} (${d.kind})`).join(", ");

/**
 * Chooses the device to install on. `which` is a kind (`iphone`, `ipad`, `watch`, `vision`, `tv`), a device's name or its
 * id; left out, every connected device that fits the app is a candidate. One candidate is the choice, several are for a
 * person (or a flag) to settle, and none says what to check.
 *
 * @param devices - The physical devices this Mac can see.
 * @param platform - The app's platform.
 * @param which - `--device`, or the `HOLOCRON_APPLE_DEVICE` value.
 */
export function chooseDevice(
	devices: readonly NativeDevice[],
	platform: ApplePlatform,
	which: string | undefined
): DeviceChoice {
	const fits = FITS[platform];
	const wanted = which?.trim().toLowerCase();
	const matches =
		wanted === undefined || wanted === ""
			? devices
			: devices.filter(
					(d) => d.id.toLowerCase() === wanted || d.name.toLowerCase() === wanted || d.kind === wanted
				);
	if (devices.length === 0) return { kind: "none", message: `no device found. ${CHECK}` };
	if (matches.length === 0) {
		return { kind: "none", message: `no device matches "${which}". Devices seen: ${names(devices)}` };
	}
	const fitting = matches.filter((d) => fits.includes(d.kind));
	if (fitting.length === 0) {
		return {
			kind: "none",
			message: `${which === undefined ? "the devices seen" : `"${which}"`} (${names(matches)}) cannot run a ${platform} app`,
		};
	}
	const connected = fitting.filter((d) => d.connected);
	if (connected.length === 0) {
		return {
			kind: "none",
			message: `${names(fitting)} ${fitting.length === 1 ? "is" : "are"} not connected. ${CHECK}`,
		};
	}
	return connected.length === 1 ? { kind: "one", device: connected[0]! } : { kind: "many", devices: connected };
}
