import { describe, expect, it } from "vitest";

import type { TasksConfig } from "../../../config/schema/index.js";
import { TREE } from "../test-fixtures.js";
import { workspacePackages } from "../workspace-packages/index.js";
import { deployTargets } from "./deploy-targets.js";

describe("deployTargets", () => {
	const all = workspacePackages("/repo", TREE);
	const manifest = (tasks: TasksConfig["tasks"]) => new Map([["/repo/packages/app", { tasks }]]);

	it("picks only deploy tasks with on: release, resolving their options", () => {
		const targets = deployTargets(
			all,
			manifest([
				"test:unit",
				{ name: "deploy", with: { on: "push" } },
				{
					name: "deploy",
					with: { on: "release", channel: "beta", paths: ["docs/"] },
				},
			])
		);
		expect(targets).toEqual([
			{
				pkg: expect.objectContaining({ name: "@theholocron/app" }),
				channel: "beta",
				paths: ["docs/"],
			},
		]);
	});

	it("defaults the channel to main (stable), with no explicit paths or requirements", () => {
		const [target] = deployTargets(all, manifest([{ name: "deploy", with: { on: "release" } }]));
		expect(target).toMatchObject({ channel: "main", paths: undefined });
	});

	it("does not pick the old spelling `delivery.deploy`, which is no task any more", () => {
		const targets = deployTargets(all, manifest([{ name: "delivery.deploy", with: { on: "release" } }]));
		expect(targets).toEqual([]);
	});

	it("ignores a bare deploy and packages with no manifest", () => {
		expect(deployTargets(all, manifest(["deploy"]))).toEqual([]);
		expect(deployTargets(all, new Map())).toEqual([]);
	});
});
