import { join } from "node:path";

import type { AppleApp } from "./apple-app.js";
import type { Runner, RunOptions } from "./shell.js";

/** A safe, actionable error without copying tool output or paths into release logs. */
export async function archiveProblem(
	runner: Runner,
	run: Pick<RunOptions, "cwd" | "env">,
	app: AppleApp,
	archive: string,
	buildNumber: string,
	version: string,
	teamId: string
): Promise<string | undefined> {
	const metadata = await runner.capture(
		"plutil",
		["-extract", "ApplicationProperties.ApplicationPath", "raw", "-o", "-", join(archive, "Info.plist")],
		run
	);
	const product = metadata.stdout.trim();
	if (metadata.code !== 0 || !/^Applications\/[^/\\\r\n]+\.app$/.test(product))
		return "could not locate the application in the archive";
	const bundlePath = join(archive, "Products", product);
	const plist = join(bundlePath, ...(app.platform === "macos" ? ["Contents"] : []), "Info.plist");

	for (const [field, expected] of [
		["CFBundleIdentifier", app.bundleId],
		["CFBundleVersion", buildNumber],
		["CFBundleShortVersionString", version],
	] as const) {
		const output = await runner.capture("plutil", ["-extract", field, "raw", "-o", "-", plist], run);
		if (output.code !== 0 || output.stdout.trim() !== expected)
			return `archive ${field} did not match the expected value`;
	}
	const verification = await runner.capture("codesign", ["--verify", "--deep", "--strict", bundlePath], run);
	if (verification.code !== 0) return "archive code signature verification did not succeed";
	const signing = await runner.capture("codesign", ["--display", "--verbose=4", bundlePath], run);
	const lines = signing.stderr.split(/\r?\n/);
	if (
		signing.code !== 0 ||
		!lines.includes(`TeamIdentifier=${teamId}`) ||
		!lines.includes(`Identifier=${app.bundleId}`)
	) {
		return "archive signing team or identifier did not match the expected value";
	}
	return undefined;
}
