import type { ApplePlatform } from "./apple-app.js";

/** What Xcode and `simctl` call each platform's simulator. */
const SIMULATORS: Record<Exclude<ApplePlatform, "macos">, { name: string; runtime: string; device: RegExp }> = {
	ios: { name: "iOS Simulator", runtime: "iOS", device: /iPhone/ },
	visionos: { name: "visionOS Simulator", runtime: "xrOS", device: /Vision/ },
	watchos: { name: "watchOS Simulator", runtime: "watchOS", device: /Watch/ },
	tvos: { name: "tvOS Simulator", runtime: "tvOS", device: /TV/ },
};

/** A simulator as `xcrun simctl list devices available --json` writes it. */
interface SimctlDevice {
	readonly name?: unknown;
	readonly state?: unknown;
	readonly isAvailable?: unknown;
}

/** The numbers of a runtime key, `com.apple.CoreSimulator.SimRuntime.iOS-18-2` to `[18, 2]`, so versions sort as numbers. */
const runtimeVersion = (key: string): number[] =>
	key
		.replace(/^.*\./, "")
		.split("-")
		.slice(1)
		.map((part) => Number.parseInt(part, 10) || 0);

const compareVersions = (a: number[], b: number[]): number => {
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const difference = (b[i] ?? 0) - (a[i] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
};

/**
 * Picks the simulator to test on from the output of `xcrun simctl list devices available --json`: the newest runtime of
 * the platform, and in it a booted device of the right family, else the first available one. `undefined` when there is
 * none, or the text is not what `simctl` writes.
 *
 * @param json - The text `simctl` wrote.
 * @param platform - The app's platform; macOS has no simulator.
 */
export function pickSimulator(json: string, platform: ApplePlatform): string | undefined {
	if (platform === "macos") return undefined;
	const facts = SIMULATORS[platform];
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return undefined;
	}
	const devices = (parsed as { devices?: Record<string, unknown> } | null)?.devices;
	if (typeof devices !== "object" || devices === null) return undefined;
	const runtimes = Object.keys(devices)
		.filter((key) => key.includes(`SimRuntime.${facts.runtime}-`))
		.sort((a, b) => compareVersions(runtimeVersion(a), runtimeVersion(b)));
	for (const runtime of runtimes) {
		const list = (Array.isArray(devices[runtime]) ? devices[runtime] : []) as SimctlDevice[];
		const fits = list.filter(
			(device) =>
				typeof device.name === "string" && device.isAvailable !== false && facts.device.test(device.name)
		);
		const chosen = fits.find((device) => device.state === "Booted") ?? fits[0];
		if (chosen) return chosen.name as string;
	}
	return undefined;
}

/**
 * The `-destination` of an `xcodebuild` call. A build with no simulator named takes the platform's generic simulator,
 * which needs none installed; a test needs a real one, so the caller passes the name.
 *
 * @param platform - The app's platform.
 * @param simulator - The simulator's name, when there is one.
 */
export function destinationFor(platform: ApplePlatform, simulator: string | undefined): string {
	if (platform === "macos") return "platform=macOS";
	const name = SIMULATORS[platform].name;
	return simulator === undefined ? `generic/platform=${name}` : `platform=${name},name=${simulator}`;
}

/**
 * The `-destination` of an archive: the platform's devices, whichever one, with no simulator and no named device.
 *
 * @param platform - The app's platform.
 */
export function archiveDestination(platform: ApplePlatform): string {
	const names: Record<ApplePlatform, string> = {
		ios: "iOS",
		macos: "macOS",
		visionos: "visionOS",
		watchos: "watchOS",
		tvos: "tvOS",
	};
	return `generic/platform=${names[platform]}`;
}
