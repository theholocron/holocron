/**
 * `native` capability for Apple: builds, tests, installs and opens an Xcode app with Xcode's own command line tools.
 *
 * A build or a test never touches an installed app: it builds unsigned, for the simulator or for this Mac, into a
 * folder of its own under the user's cache. `install` and `open` act on a real device or the Applications folder and
 * follow the rules at the top of `install.ts`. Everything runs as a program and an argument list, never through a shell.
 */

import type {
	Native,
	NativeApp,
	NativeCheck,
	NativeDevice,
	NativeInstallOptions,
	NativeReleaseOptions,
	NativeResult,
	NativeRunOptions,
} from "@theholocron/cli";

import { checkApps } from "../check.js";
import { type AppleContext, failure, result } from "../context.js";
import { destinationFor, pickSimulator } from "../destination.js";
import { listDevices } from "../devices.js";
import { installOnDevice, installOnMac, openInXcode } from "../install.js";
import { prepare } from "../prepare.js";
import { releaseApp } from "../release.js";
import { displayCommand } from "../shell.js";
import { derivedDataPath, xcodebuildArgs } from "../xcodebuild.js";

export type { AppleContext } from "../context.js";

/** The `native` capability, backed by Xcode on this Mac. */
export class AppleNative implements Native {
	readonly key = "native" as const;
	readonly providerName = "apple";

	constructor(private readonly ctx: AppleContext) {}

	/** Builds the app unsigned for the simulator or this Mac. */
	build(app: NativeApp, options: NativeRunOptions): Promise<NativeResult> {
		return this.run("build", app, options);
	}

	/** Runs the scheme's tests the same way. */
	test(app: NativeApp, options: NativeRunOptions): Promise<NativeResult> {
		return this.run("test", app, options);
	}

	/** The physical devices this Mac can see. Read-only. */
	listDevices(): Promise<NativeDevice[]> {
		return listDevices(this.ctx);
	}

	/** Builds signed and installs over the copy that is there; never uninstalls. */
	async install(native: NativeApp, options: NativeInstallOptions): Promise<NativeResult> {
		const prepared = prepare(this.ctx, native, options.dryRun, "installing an Apple app");
		if ("done" in prepared) return prepared.done;
		return prepared.app.platform === "macos"
			? installOnMac(this.ctx, prepared.app, options)
			: installOnDevice(this.ctx, prepared.app, options);
	}

	/** Makes the project if it is generated and opens it in Xcode. */
	async open(
		native: NativeApp,
		options: NativeRunOptions & Pick<NativeInstallOptions, "confirm">
	): Promise<NativeResult> {
		const prepared = prepare(this.ctx, native, options.dryRun, "opening an Apple app in Xcode");
		if ("done" in prepared) return prepared.done;
		return openInXcode(this.ctx, prepared.app, options);
	}

	/** Uploads to TestFlight (`preview`) or prepares the App Store draft (`production`); never submits. */
	async release(
		native: NativeApp,
		target: "preview" | "production",
		options: NativeReleaseOptions
	): Promise<NativeResult> {
		const prepared = prepare(this.ctx, native, options.dryRun, "releasing an Apple app");
		if ("done" in prepared) return prepared.done;
		return releaseApp(this.ctx, prepared.app, target, options);
	}

	/** The rows of `doctor native`. Read-only. */
	check(apps: readonly NativeApp[]): Promise<NativeCheck[]> {
		return checkApps(this.ctx, apps);
	}

	private async run(action: "build" | "test", native: NativeApp, options: NativeRunOptions): Promise<NativeResult> {
		const prepared = prepare(this.ctx, native, options.dryRun, "building an Apple app");
		if ("done" in prepared) return prepared.done;
		const app = prepared.app;

		let simulator = app.simulator;
		if (action === "test" && app.platform !== "macos" && simulator === undefined) {
			if (options.dryRun) {
				simulator = "<an available simulator>";
			} else {
				const listed = await this.ctx.runner.capture("xcrun", [
					"simctl",
					"list",
					"devices",
					"available",
					"--json",
				]);
				simulator = listed.code === 0 ? pickSimulator(listed.stdout, app.platform) : undefined;
				if (simulator === undefined) {
					return result(
						"fail",
						listed.code === 0
							? `no ${app.platform} simulator is available; install one in Xcode or set \`simulator\` in the app's config`
							: failure("xcrun simctl", listed)
					);
				}
			}
		}

		const derivedData = derivedDataPath(this.ctx.cacheRoot, app);
		const build = xcodebuildArgs(app, action, destinationFor(app.platform, simulator), derivedData);
		const commands = [
			...(app.generate ? [displayCommand(app.generate[0]!, app.generate.slice(1))] : []),
			displayCommand("xcodebuild", build),
		];
		const verb = action === "build" ? "built" : "tested";
		if (options.dryRun) return result("ok", `would ${action} ${app.name} (scheme ${app.scheme})`, commands);

		const run = { cwd: app.dir, ...(options.onOutput ? { onOutput: options.onOutput } : {}) };
		if (app.generate) {
			const generated = await this.ctx.runner.stream(app.generate[0]!, app.generate.slice(1), run);
			if (generated.code !== 0) return result("fail", failure(app.generate[0]!, generated), commands);
		}
		const done = await this.ctx.runner.stream("xcodebuild", build, run);
		return done.code === 0
			? result("ok", `${verb} ${app.name} (scheme ${app.scheme})`, commands)
			: result("fail", failure("xcodebuild", done), commands);
	}
}
