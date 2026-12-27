/**
 * `doctor native`: what is missing on this Mac for the declared Xcode apps. Read-only: it runs only commands that report
 * (`xcodebuild -version`, `xcodebuild -license check`, `xcodegen --version`, `xcrun simctl list`, `security
 * find-identity`) and changes nothing. Off a Mac there is nothing to check, which is one skipped row, not a failure.
 */

import { join } from "node:path";

import type { NativeApp, NativeCheck } from "@theholocron/cli";

import { type AppleApp, AppleConfigError, parseAppleApp } from "./apple-app.js";
import type { AppleContext } from "./context.js";
import { pickSimulator } from "./destination.js";

const SIMULATOR_LIST = ["simctl", "list", "devices", "available", "--json"] as const;

/**
 * The checks of `doctor native`, one row each.
 *
 * @param ctx - The machine.
 * @param natives - The apps the `native` provider builds.
 */
export async function checkApps(ctx: AppleContext, natives: readonly NativeApp[]): Promise<NativeCheck[]> {
	const rows: NativeCheck[] = [];
	const apps: AppleApp[] = [];
	for (const native of natives) {
		try {
			apps.push(parseAppleApp(native));
		} catch (error) {
			if (!(error instanceof AppleConfigError)) throw error;
			rows.push({ id: `config:${native.name}`, status: "fail", detail: error.message });
		}
	}
	if (ctx.platform !== "darwin") {
		return [
			...rows,
			{
				id: "xcode",
				status: "skip",
				detail: `Xcode only runs on a Mac (this is ${ctx.platform}), so nothing here was checked`,
			},
		];
	}

	const version = await ctx.runner.capture("xcodebuild", ["-version"]);
	if (version.code === 0) {
		rows.push({ id: "xcode", status: "ok", detail: version.stdout.split("\n")[0]?.trim() || "Xcode is installed" });
		const license = await ctx.runner.capture("xcodebuild", ["-license", "check"]);
		rows.push(
			license.code === 0
				? { id: "license", status: "ok", detail: "the Xcode license is accepted" }
				: {
						id: "license",
						status: "fail",
						detail: "the Xcode license is not accepted",
						problems: ["Run `sudo xcodebuild -license` and accept it"],
					}
		);
	} else {
		rows.push({
			id: "xcode",
			status: "fail",
			detail: "Xcode's command line tools did not answer",
			problems: ["Install Xcode from the App Store, then `xcode-select --switch /Applications/Xcode.app`"],
		});
	}

	if (apps.some((app) => app.generate?.[0] === "xcodegen")) {
		const xcodegen = await ctx.runner.capture("xcodegen", ["--version"]);
		rows.push(
			xcodegen.code === 0
				? { id: "xcodegen", status: "ok", detail: `xcodegen ${xcodegen.stdout.trim()}`.trim() }
				: {
						id: "xcodegen",
						status: "fail",
						detail: "xcodegen is not installed, and an app generates its project with it",
						problems: ["Run `brew install xcodegen`"],
					}
		);
	}

	const platforms = [...new Set(apps.filter((app) => app.platform !== "macos").map((app) => app.platform))];
	if (platforms.length > 0) {
		const listed = await ctx.runner.capture("xcrun", [...SIMULATOR_LIST]);
		for (const platform of platforms) {
			const named = apps.filter((app) => app.platform === platform && app.simulator !== undefined);
			const picked = listed.code === 0 ? pickSimulator(listed.stdout, platform) : undefined;
			const missing = named.filter((app) => listed.code !== 0 || !listed.stdout.includes(`"${app.simulator}"`));
			if (missing.length > 0) {
				rows.push({
					id: `simulator:${platform}`,
					status: "fail",
					detail: `no ${platform} simulator named ${missing.map((app) => `"${app.simulator}"`).join(", ")} is available`,
					problems: [
						"Install the runtime in Xcode's Settings, Components, or change `simulator` in the app's config",
					],
				});
			} else if (picked === undefined) {
				rows.push({
					id: `simulator:${platform}`,
					status: "fail",
					detail: `no ${platform} simulator is available`,
					problems: ["Install the runtime in Xcode's Settings, Components"],
				});
			} else {
				rows.push({
					id: `simulator:${platform}`,
					status: "ok",
					detail: `${picked} is available for ${platform}`,
				});
			}
		}
	}

	for (const app of apps) {
		for (const required of app.requires) {
			const present = ctx.exists(join(app.dir, required.path));
			rows.push(
				present
					? { id: `requires:${app.name}`, status: "ok", detail: `${required.path} is there` }
					: {
							id: `requires:${app.name}`,
							status: "fail",
							detail: `${required.path} is missing`,
							...(required.hint ? { problems: [required.hint] } : {}),
						}
			);
		}
	}

	const identities = await ctx.runner.capture("security", ["find-identity", "-v", "-p", "codesigning"]);
	const count = Number.parseInt(/(\d+) valid identit/.exec(identities.stdout)?.[1] ?? "0", 10);
	rows.push(
		count > 0
			? { id: "signing", status: "ok", detail: `${count} signing identit${count === 1 ? "y" : "ies"} found` }
			: {
					id: "signing",
					status: "fail",
					detail: "no signing identity found",
					problems: ["Sign in with an Apple ID in Xcode's Settings, Accounts, so it can make one"],
				}
	);
	return rows;
}
