import type { TaskEntry } from "../../config/schema/index.js";
import { generateThinCallerContent } from "../github-action-thin-callers/index.js";
import { inlineCaller } from "../inline-caller/index.js";
import { renameCaller } from "../rename-caller/index.js";

import { field } from "./field.js";
import { refuse } from "./refuse.js";
import type { TestflightApp } from "./testflight-caller.type.js";

const FIELDS = new Set(["app", "ref", "environment", "runner", "xcode-version", "node-version"]);
const RUNNERS = new Set(["macos-15", "macos-15-intel", "macos-26", "macos-26-intel"]);
const PLATFORMS = new Set(["ios", "macos", "tvos", "visionos"]);

/**
 * Render a protected internal TestFlight workflow, always inline. Caller inputs cannot specify a deployment command,
 * arbitrary environment variables or an alternate bundle/team/group: these belong to the root app declaration.
 * Only simple literal branch/app/group/version names are allowed so no input becomes an Actions expression.
 *
 * @param entry - The opted-in delivery task.
 * @param apps - The CLI's root Apple app declarations.
 */
export function testflightCaller(
	entry: TaskEntry,
	apps: readonly TestflightApp[]
): { bundleId: string; content: string } {
	if (entry.inline !== true) refuse("set inline: true so the protected Environment belongs to this repository");
	if (entry.required === true || entry.sentinel === true)
		refuse("delivery must not be a pull-request or Sentinel check");
	if (entry.paths !== undefined) refuse("the exact trusted branch is the only push filter");
	const data = entry.with ?? {};
	for (const name of Object.keys(data)) if (!FIELDS.has(name)) refuse(`unknown setting \`${name}\``);
	const name = field(data, "app", /^[A-Za-z0-9][A-Za-z0-9._-]*$/);
	const ref = field(data, "ref", /^[A-Za-z0-9][A-Za-z0-9._/-]*$/);
	if (
		ref.includes("..") ||
		ref.startsWith("refs/") ||
		ref.split("/").some((part) => !part || part.startsWith(".") || part.endsWith(".") || part.endsWith(".lock"))
	) {
		refuse("ref must be a literal branch name without a refs/ prefix, not a pattern");
	}
	const environment = field(data, "environment", /^[a-z0-9][a-z0-9-]*$/);
	const runner = field(data, "runner", /^macos-[0-9]+(?:-intel)?$/);
	if (!RUNNERS.has(runner)) refuse("runner must be an explicit supported GitHub-hosted macOS label");
	const xcode = field(data, "xcode-version", /^[0-9]+\.[0-9]+(?:\.[0-9]+)?$/);
	const node = field(data, "node-version", /^[0-9]+\.[0-9]+\.[0-9]+$/);
	if (Number(node.split(".")[0]) < 22) refuse("node-version must be an exact Node.js release (22 or later)");
	const matches = apps.filter((app) => app.name === name);
	const match = matches[0];
	if (match === undefined || matches.length !== 1 || match.kind !== "apple" || match.apple === undefined) {
		refuse("app must name exactly one root Apple app");
	}
	const apple = match.apple;
	const bundleId = field(apple, "bundleId", /^[A-Za-z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9][A-Za-z0-9-]*)+$/);
	const platform = field(apple, "platform", /^[a-z]+$/);
	if (!PLATFORMS.has(platform)) refuse("app platform must support standalone TestFlight delivery");
	const group = field(apple, "testflightGroup", /^[A-Za-z0-9][A-Za-z0-9._ -]*$/);
	const team = field(apple, "developerTeamId", /^[A-Z0-9]{10}$/);
	const caller = generateThinCallerContent("deploy-testflight", {
		app: name,
		ref,
		environment,
		runner,
		"xcode-version": xcode,
		"node-version": node,
		"bundle-id": bundleId,
		platform,
		group,
		"developer-team-id": team,
	})
		.replace("__HOLOCRON_TESTFLIGHT_REF__", `"${ref}"`)
		.replace("__HOLOCRON_TESTFLIGHT_BUNDLE__", bundleId.toLowerCase());
	// The group is the app's bundle ID, regardless of the workflow's file name or Environment. This also serializes
	// attempts through a renamed caller, because the build-number sequence belongs to the app and not the task.
	const renamed = entry.id === undefined ? caller : renameCaller(caller, "deploy-testflight", entry.id);
	return { bundleId: bundleId.toLowerCase(), content: inlineCaller(renamed, "deploy-testflight") };
}
