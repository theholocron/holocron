import { describe, expect, it, vi } from "vitest";

const { recordCliRun, createCommandRunDeps, repoSlug } = vi.hoisted(() => ({
	recordCliRun: vi.fn(async (..._args: unknown[]) => {}),
	createCommandRunDeps: vi.fn((..._args: unknown[]) => ({ marker: "record" })),
	repoSlug: vi.fn(),
}));

vi.mock("../record-cli-run/index.js", () => ({ recordCliRun }));
vi.mock("../command-run-deps/index.js", () => ({ createCommandRunDeps }));
vi.mock("../../credentials-environments/index.js", () => ({ repoSlug }));
vi.mock("../logger/index.js", () => ({ getLogger: () => ({ info: vi.fn() }) }));

import { recordThisRun } from "./record-this-run.js";

const input = { words: ["sync"], args: ["sync"], cwd: "/repo", org: "acme", startedAt: 1, exitCode: 0 };

describe("recordThisRun", () => {
	it("records with the real parts wired in", async () => {
		await recordThisRun(input);
		expect(createCommandRunDeps).toHaveBeenCalledWith(expect.objectContaining({ cwd: "/repo", org: "acme" }));
		const [passed, deps] = recordCliRun.mock.calls[0] as unknown as [
			typeof input,
			{ actor: unknown; now: () => number },
		];
		expect(passed).toBe(input);
		expect(deps.actor).toMatchObject({ actor: expect.stringMatching(/^(agent|human)$/) });
		expect(typeof deps.now()).toBe("number");
	});

	it("reads the repository from the origin remote, and has none when it cannot", async () => {
		await recordThisRun(input);
		const { repo } = recordCliRun.mock.calls[0]?.[1] as unknown as {
			repo: (cwd: string) => Promise<string | undefined>;
		};
		repoSlug.mockResolvedValueOnce("theholocron/holocron");
		expect(await repo("/repo")).toBe("theholocron/holocron");
		repoSlug.mockRejectedValueOnce(new Error("no remote"));
		expect(await repo("/repo")).toBeUndefined();
	});
});
