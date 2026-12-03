import { beforeEach, describe, expect, it, vi } from "vitest";

const approveStages = vi.hoisted(() => vi.fn());
vi.mock("./approve-stages/index.js", () => ({ approveStages }));
const confirm = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@inquirer/prompts", () => ({ confirm }));

import { runCommand } from "../run-command.testing.js";
import { publishApproveCommand } from "./publish-approve.command.js";
import { publishApproveEntry } from "./publish-approve.entry.js";

beforeEach(() => {
	vi.clearAllMocks();
	process.exitCode = undefined;
	approveStages.mockResolvedValue({ status: "ok", approved: [], failed: [] });
});

describe("publish approve command", () => {
	it("passes the flags through", async () => {
		await runCommand(publishApproveCommand, [
			"approve",
			"--yes",
			"--otp",
			"123456",
			"--group",
			"clients",
			"--package",
			"@theholocron/a",
			"--exclude-group",
			"skills",
			"--dry-run",
		]);
		expect(approveStages.mock.calls[0]![0]).toMatchObject({
			cwd: "/repo",
			dryRun: true,
			yes: true,
			otp: "123456",
			group: "clients",
			onlyPackages: ["@theholocron/a"],
			excludeGroups: ["skills"],
		});
	});

	it("leaves unset options out, and exits non-zero on a failure", async () => {
		approveStages.mockResolvedValue({ status: "fail", approved: [], failed: ["1"] });
		await runCommand(publishApproveCommand, ["approve"]);
		const input = approveStages.mock.calls[0]![0] as Record<string, unknown>;
		for (const key of ["group", "excludeGroups", "onlyPackages", "otp"]) expect(key in input).toBe(false);
		expect(process.exitCode).toBe(1);
	});

	it("asks the question only on a terminal", async () => {
		const original = process.stdin.isTTY;
		try {
			process.stdin.isTTY = true;
			await runCommand(publishApproveCommand, ["approve"]);
			const ask = (approveStages.mock.calls[0]![0] as { confirm: (m: string) => Promise<boolean> }).confirm;
			expect(await ask("Go?")).toBe(true);
			expect(confirm).toHaveBeenCalledWith({ message: "Go?", default: false });
			process.stdin.isTTY = false;
			await runCommand(publishApproveCommand, ["approve"]);
			expect("confirm" in (approveStages.mock.calls[1]![0] as object)).toBe(false);
		} finally {
			process.stdin.isTTY = original;
		}
	});

	it("has a menu entry that supports a dry run", () => {
		expect(publishApproveEntry).toMatchObject({ name: "publish approve", supportsDryRun: true });
	});
});
