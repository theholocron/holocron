import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	NOTIFICATIONS_WORKFLOW_NAME,
	NOTIFICATIONS_WORKFLOW_PATH,
	renderNotificationsWorkflow,
	UNWATCHED_WORKFLOWS,
} from "./notifications-workflow.js";

const listed = (text: string): string[] =>
	(text.match(/ {4}workflows:\n((?: {6}- .*\n)+) {4}types:/)?.[1] ?? "")
		.split("\n")
		.filter(Boolean)
		.map((line) => line.replace(/^ {6}- /, ""));

describe("renderNotificationsWorkflow (#1579)", () => {
	it("writes each name once, as a plain entry for a task id and quoted for anything else", () => {
		const text = renderNotificationsWorkflow({
			workflows: ["test:unit", "release", "release", "Deploy Docs"],
		}) as string;
		expect(listed(text)).toEqual(["test:unit", "release", '"Deploy Docs"']);
		expect(text).not.toContain("__WORKFLOWS__");
	});

	it("never watches itself or repo sync, so a failure here cannot loop", () => {
		expect(UNWATCHED_WORKFLOWS).toEqual([NOTIFICATIONS_WORKFLOW_NAME, "sync-repo"]);
		const text = renderNotificationsWorkflow({ workflows: ["Notifications", "sync-repo", "build"] }) as string;
		expect(listed(text)).toEqual(["build"]);
	});

	it("returns nothing when no workflow is left, because workflow_run needs one", () => {
		expect(renderNotificationsWorkflow({ workflows: [] })).toBeUndefined();
		expect(renderNotificationsWorkflow({ workflows: ["Notifications"] })).toBeUndefined();
	});

	it("posts through the org's webhook secrets and does not hard-code one repository", () => {
		const text = renderNotificationsWorkflow({ workflows: ["build"] }) as string;
		expect(text).toContain("secrets.HOLOCRON_NOTIFY_WEBHOOK_ALERTS");
		expect(text).toContain("secrets.HOLOCRON_NOTIFY_WEBHOOK_DEPLOYS");
		expect(text).toContain("${GITHUB_REPOSITORY}");
		expect(text).not.toMatch(/ci\.(sync-repo|deploy-preview|check-preview)\.yml/);
		expect(NOTIFICATIONS_WORKFLOW_PATH).toBe(".github/workflows/platform.notifications.yml");
	});

	it("is a file Prettier leaves as it is", () => {
		const dir = mkdtempSync(join(tmpdir(), "notif-wf-"));
		try {
			const file = join(dir, "platform.notifications.yml");
			writeFileSync(file, renderNotificationsWorkflow({ workflows: ["test:unit", "release"] }) as string);
			expect(() =>
				execFileSync("pnpm", ["exec", "prettier", "--check", "--no-config", file], { stdio: "pipe" })
			).not.toThrow();
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
