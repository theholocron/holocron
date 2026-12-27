/**
 * `install` and `open` for an Xcode app. These act on someone's real device or on the Applications folder of this Mac,
 * where an app may hold real people's data, so the rules here are not optional:
 *
 * - **Install over, never uninstall.** Nothing here calls `devicectl device uninstall`, which deletes the app's data.
 * - **A failed build leaves the installed app alone.** Nothing is installed until the build is done, and on a Mac the new
 *   copy is made beside the old one and swapped in only when it is complete; the old copy is deleted last.
 * - **Ask first.** The command names the device and calls `options.confirm` before it builds or changes anything.
 * - **A locked device is not a failure.** The app is installed; launching it needs the device unlocked.
 * - **Registering a device** uses one of the account's yearly places, so it is passed to Xcode only with `--register`.
 */

import { basename, join } from "node:path";

import type { NativeDevice, NativeInstallOptions, NativeResult, NativeRunOptions } from "@theholocron/cli";

import type { AppleApp } from "./apple-app.js";
import { chooseDevice } from "./choose-device.js";
import { type AppleContext, failure, result } from "./context.js";
import { listDevices } from "./devices.js";
import { displayCommand, type ProcessResult } from "./shell.js";
import { buildSettingsArgs, builtProductPath, derivedDataPath, signedBuildArgs } from "./xcodebuild.js";

/** What Xcode says when it cannot sign for a device the account does not know. */
const UNREGISTERED =
	/(no registered devices|not registered|isn't registered|has no devices|doesn't include the currently connected device)/i;

/** Keeps the last lines of a command's output, to say why it failed, while passing every line on. */
function tail(onOutput: ((line: string) => void) | undefined, keep = 60) {
	const lines: string[] = [];
	return {
		onOutput(line: string) {
			lines.push(line);
			if (lines.length > keep) lines.shift();
			onOutput?.(line);
		},
		text: () => lines.join("\n"),
	};
}

/** Runs the project generator, if the app has one, in the app's folder. */
async function generate(
	ctx: AppleContext,
	app: AppleApp,
	options: NativeRunOptions
): Promise<{ command?: string; failed?: string }> {
	if (!app.generate) return {};
	const [program, ...args] = app.generate as [string, ...string[]];
	const command = displayCommand(program, args);
	const run = await ctx.runner.stream(program, args, {
		cwd: app.dir,
		...(options.onOutput ? { onOutput: options.onOutput } : {}),
	});
	return run.code === 0 ? { command } : { command, failed: failure(program, run) };
}

/** The device to install on: the one that was named or the only one that fits, or a person's pick among several. */
async function resolveDevice(
	ctx: AppleContext,
	app: AppleApp,
	options: NativeInstallOptions
): Promise<{ device: NativeDevice } | { done: NativeResult }> {
	if (options.dryRun && ctx.platform !== "darwin") {
		return { device: { id: "<device>", name: "<device>", kind: "device", connected: true } };
	}
	const which = options.device ?? ctx.env("APPLE_DEVICE");
	const choice = chooseDevice(await listDevices(ctx), app.platform, which);
	if (choice.kind === "one") return { device: choice.device };
	if (choice.kind === "none") return { done: result("fail", choice.message) };
	const picked = options.choose ? await options.choose(choice.devices) : undefined;
	if (picked) return { device: picked };
	const list = choice.devices.map((d) => `${d.name} (${d.kind})`).join(", ");
	return {
		done: result(
			"fail",
			options.choose
				? `no device was chosen; nothing was changed. Candidates: ${list}`
				: `several devices fit: ${list}. Name one with --device (a kind, a name or an id) or set HOLOCRON_APPLE_DEVICE`
		),
	};
}

/**
 * Builds the app signed for a device and installs it over the copy there.
 *
 * @param ctx - The machine.
 * @param app - The checked app.
 * @param options - What the person asked for.
 */
export async function installOnDevice(
	ctx: AppleContext,
	app: AppleApp,
	options: NativeInstallOptions
): Promise<NativeResult> {
	const resolved = await resolveDevice(ctx, app, options);
	if ("done" in resolved) return resolved.done;
	const { device } = resolved;
	options.onOutput?.(`Device: ${device.name}`);

	const derivedData = derivedDataPath(ctx.cacheRoot, app);
	const destination = `id=${device.id}`;
	const build = signedBuildArgs(app, destination, derivedData, options.register);
	const settings = buildSettingsArgs(app, destination, derivedData);
	const product = "<the built app>";
	const commands = [
		...(app.generate ? [displayCommand(app.generate[0]!, app.generate.slice(1))] : []),
		displayCommand("xcodebuild", build),
		displayCommand("xcrun", ["devicectl", "device", "install", "app", "--device", device.id, product]),
		displayCommand("xcrun", ["devicectl", "device", "process", "launch", "--device", device.id, app.bundleId]),
	];
	if (options.dryRun) return result("ok", `would install ${app.name} on ${device.name}`, commands);

	const summary = `Install ${app.name} on ${device.name}? It goes over the copy that is there; nothing is uninstalled.`;
	if (!(await options.confirm(summary))) return result("skip", "not confirmed; nothing was changed");

	const made = await generate(ctx, app, options);
	if (made.failed) return result("fail", made.failed, commands);
	const output = tail(options.onOutput);
	const built = await ctx.runner.stream("xcodebuild", build, { cwd: app.dir, onOutput: output.onOutput });
	if (built.code !== 0) {
		const unregistered = !options.register && UNREGISTERED.test(output.text());
		return result(
			"fail",
			unregistered
				? `the build could not be signed because ${device.name} is not registered with the account. Registering it uses one of the account's yearly device places; run again with --register to allow that. The installed app was not touched`
				: `${failure("xcodebuild", built)}; the installed app was not touched`,
			commands
		);
	}

	const found = await ctx.runner.capture("xcodebuild", settings, { cwd: app.dir });
	const path = found.code === 0 ? builtProductPath(found.stdout, app.bundleId) : undefined;
	if (path === undefined) {
		return result(
			"fail",
			"built, but could not find the app that was made; the installed app was not touched",
			commands
		);
	}
	const installed = await ctx.runner.stream(
		"xcrun",
		["devicectl", "device", "install", "app", "--device", device.id, path],
		{ cwd: app.dir, ...(options.onOutput ? { onOutput: options.onOutput } : {}) }
	);
	if (installed.code !== 0) {
		return result(
			"fail",
			`${failure("devicectl install", installed)}; the copy on the device is as it was`,
			commands
		);
	}
	const launched = await ctx.runner.stream(
		"xcrun",
		["devicectl", "device", "process", "launch", "--device", device.id, app.bundleId],
		{ cwd: app.dir, ...(options.onOutput ? { onOutput: options.onOutput } : {}) }
	);
	return launched.code === 0
		? result("ok", `installed ${app.name} on ${device.name}`, commands)
		: result("ok", `installed ${app.name} on ${device.name}. Unlock it and open the app.`, commands);
}

/**
 * Builds a Mac app signed and puts it in the Applications folder without deleting the old copy first: the new one is
 * copied beside it under a temporary name, the old one is moved aside, the new one is renamed into place, and only then
 * is the old one removed. If any step fails, the old copy is put back.
 *
 * @param ctx - The machine.
 * @param app - The checked app.
 * @param options - What the person asked for.
 */
export async function installOnMac(
	ctx: AppleContext,
	app: AppleApp,
	options: NativeInstallOptions
): Promise<NativeResult> {
	const derivedData = derivedDataPath(ctx.cacheRoot, app);
	const destination = "platform=macOS";
	const build = signedBuildArgs(app, destination, derivedData, false);
	const settings = buildSettingsArgs(app, destination, derivedData);
	const staging = (name: string) => join(ctx.installDir, `.${name}.holocron-new`);
	const commands = (product: string, name: string) => [
		...(app.generate ? [displayCommand(app.generate[0]!, app.generate.slice(1))] : []),
		displayCommand("xcodebuild", build),
		displayCommand("ditto", [product, staging(name)]),
	];
	if (options.dryRun) {
		return result("ok", `would install ${app.name} in ${ctx.installDir}`, commands("<the built app>", "<app>.app"));
	}

	const summary = `Install ${app.name} in ${ctx.installDir}? The old copy stays until the new one is complete.`;
	if (!(await options.confirm(summary))) return result("skip", "not confirmed; nothing was changed");

	const made = await generate(ctx, app, options);
	if (made.failed) return result("fail", made.failed);
	const output = tail(options.onOutput);
	const built = await ctx.runner.stream("xcodebuild", build, { cwd: app.dir, onOutput: output.onOutput });
	if (built.code !== 0) return result("fail", `${failure("xcodebuild", built)}; the installed app was not touched`);
	const found = await ctx.runner.capture("xcodebuild", settings, { cwd: app.dir });
	const product = found.code === 0 ? builtProductPath(found.stdout, app.bundleId) : undefined;
	if (product === undefined) {
		return result("fail", "built, but could not find the app that was made; the installed app was not touched");
	}

	const name = basename(product);
	const next = staging(name);
	const final = join(ctx.installDir, name);
	const old = join(ctx.installDir, `.${name}.holocron-old`);
	const ran = commands(product, name);
	// A leftover from an earlier run that stopped is ours, so it is safe to clear.
	await ctx.files.remove(next);
	const copied: ProcessResult = await ctx.runner.stream("ditto", [product, next], {
		...(options.onOutput ? { onOutput: options.onOutput } : {}),
	});
	if (copied.code !== 0) {
		await ctx.files.remove(next);
		return result("fail", `${failure("ditto", copied)}; the installed app was not touched`, ran);
	}
	const hadOld = ctx.exists(final);
	try {
		if (hadOld) await ctx.files.rename(final, old);
		await ctx.files.rename(next, final);
	} catch (error) {
		// Put the old copy back, and take the half-made one away.
		if (hadOld && !ctx.exists(final)) await ctx.files.rename(old, final).catch(() => undefined);
		await ctx.files.remove(next);
		return result(
			"fail",
			`could not put the new copy in place (${error instanceof Error ? error.message : String(error)}); the old copy is as it was`,
			ran
		);
	}
	if (hadOld) await ctx.files.remove(old);
	return result("ok", `installed ${app.name} in ${ctx.installDir}`, ran);
}

/**
 * Makes the project, if the app generates it, and opens it in Xcode.
 *
 * @param ctx - The machine.
 * @param app - The checked app.
 * @param options - What the person asked for.
 */
export async function openInXcode(
	ctx: AppleContext,
	app: AppleApp,
	options: NativeRunOptions & Pick<NativeInstallOptions, "confirm">
): Promise<NativeResult> {
	const target = join(app.dir, app.container.path);
	const open = displayCommand("open", ["-a", "Xcode", target]);
	const commands = [...(app.generate ? [displayCommand(app.generate[0]!, app.generate.slice(1))] : []), open];
	if (options.dryRun) return result("ok", `would open ${app.name} in Xcode`, commands);
	if (!(await options.confirm(`Open ${app.name} in Xcode?`)))
		return result("skip", "not confirmed; nothing was opened");
	const made = await generate(ctx, app, options);
	if (made.failed) return result("fail", made.failed, commands);
	const opened = await ctx.runner.stream("open", ["-a", "Xcode", target], {
		...(options.onOutput ? { onOutput: options.onOutput } : {}),
	});
	return opened.code === 0
		? result("ok", `opened ${app.name} in Xcode`, commands)
		: result("fail", failure("open", opened), commands);
}
