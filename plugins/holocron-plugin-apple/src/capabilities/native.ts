/**
 * `native` capability for Apple: builds and tests an Xcode app with Xcode's own command line tools.
 *
 * A build or a test never touches an installed app: it builds unsigned, for the simulator or for this Mac, into a
 * folder of its own under the user's cache. Everything runs as a program and an argument list, never through a shell.
 */

import { join } from "node:path";

import type { Native, NativeApp, NativeResult, NativeRunOptions } from "@theholocron/cli";

import { type AppleApp, AppleConfigError, parseAppleApp } from "../apple-app.js";
import { destinationFor, pickSimulator } from "../destination.js";
import { displayCommand, type ProcessResult, type Runner } from "../shell.js";
import { derivedDataPath, xcodebuildArgs } from "../xcodebuild.js";

/** What the capability needs from the machine; tests replace each part. */
export interface AppleContext {
	/** Runs the tools. */
	readonly runner: Runner;
	/** The operating system, as Node's `process.platform` names it. Only `darwin` has Xcode. */
	readonly platform: string;
	/** Whether a path exists. */
	readonly exists: (path: string) => boolean;
	/** The user's cache folder, where builds put their products. */
	readonly cacheRoot: string;
}

const result = (status: NativeResult["status"], message: string, commands: readonly string[] = []): NativeResult => ({
	status,
	message,
	commands,
});

/** Why a process that did not exit with 0 did not finish, in a sentence. */
function failure(tool: string, run: ProcessResult): string {
	if (run.spawnError !== undefined) {
		return `${tool} could not start (${run.spawnError}); install Xcode and its command line tools`;
	}
	return run.code === undefined ? `${tool} was stopped` : `${tool} exited with code ${run.code}`;
}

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

	private async run(action: "build" | "test", native: NativeApp, options: NativeRunOptions): Promise<NativeResult> {
		let app: AppleApp;
		try {
			app = parseAppleApp(native);
		} catch (error) {
			if (error instanceof AppleConfigError) return result("fail", error.message);
			throw error;
		}
		// A dry run only prints what would run, so it works anywhere; a real run needs Xcode, which only a Mac has.
		if (!options.dryRun && this.ctx.platform !== "darwin") {
			return result("skip", `building an Apple app needs a Mac with Xcode (this is ${this.ctx.platform})`);
		}
		for (const required of app.requires) {
			if (!this.ctx.exists(join(app.dir, required.path))) {
				return result(
					"fail",
					`${required.path} is missing${required.hint ? `: ${required.hint}` : ""}; nothing was started`
				);
			}
		}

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
