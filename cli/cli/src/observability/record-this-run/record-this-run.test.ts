import { afterEach, describe, expect, it, vi } from "vitest";

const { recordCliRun, createCommandRunDeps, repoSlug, setLogTap, getLogger } = vi.hoisted(() => ({
	recordCliRun: vi.fn(async (..._args: unknown[]) => {}),
	createCommandRunDeps: vi.fn((..._args: unknown[]) => ({ marker: "record" })),
	repoSlug: vi.fn(),
	setLogTap: vi.fn(),
	getLogger: vi.fn(),
}));

vi.mock("../record-cli-run/index.js", () => ({ recordCliRun }));
vi.mock("../command-run-deps/index.js", () => ({ createCommandRunDeps }));
vi.mock("../log-tap/index.js", () => ({ setLogTap }));
vi.mock("../../credentials-environments/index.js", () => ({ repoSlug }));
vi.mock("../logger/index.js", () => ({ getLogger }));

import { startThisRun } from "./record-this-run.js";

const start = { words: ["sync", "specs"], args: ["sync", "specs"], cwd: "/repo", org: "acme" };
const end = { ...start, startedAt: 1, exitCode: 0 };

describe("startThisRun", () => {
	afterEach(() => vi.clearAllMocks());

	it("builds the recorder's parts at the start and records with the real ones at the end", async () => {
		const run = startThisRun(start);
		expect(createCommandRunDeps).toHaveBeenCalledWith(
			expect.objectContaining({ cwd: "/repo", org: "acme", command: "sync specs" })
		);
		await run.record(end);
		const [passed, deps] = recordCliRun.mock.calls[0] as unknown as [
			typeof end,
			{ actor: unknown; now: () => number; record: unknown },
		];
		expect(passed).toBe(end);
		expect(deps.record).toEqual({ marker: "record" });
		expect(deps.actor).toMatchObject({ actor: expect.stringMatching(/^(agent|human)$/) });
		expect(typeof deps.now()).toBe("number");
		expect(setLogTap).toHaveBeenCalledWith(undefined);
	});

	it("reads the repository from the origin remote, and has none when it cannot", async () => {
		await startThisRun(start).record(end);
		const { repo } = recordCliRun.mock.calls[0]?.[1] as unknown as {
			repo: (cwd: string) => Promise<string | undefined>;
		};
		repoSlug.mockResolvedValueOnce("theholocron/holocron");
		expect(await repo("/repo")).toBe("theholocron/holocron");
		repoSlug.mockRejectedValueOnce(new Error("no remote"));
		expect(await repo("/repo")).toBeUndefined();
	});

	it("gives the recorder the logger as it is when a line is written", async () => {
		startThisRun(start);
		const { logger } = createCommandRunDeps.mock.calls[0]?.[0] as unknown as {
			logger: { info: (o: unknown, m?: string) => void; flush: () => Promise<void> };
		};
		const info = vi.fn();
		const flush = vi.fn(async () => {});
		getLogger.mockReturnValue({ info, flush });
		logger.info({ a: 1 }, "m");
		await logger.flush();
		expect(info).toHaveBeenCalledWith({ a: 1 }, "m");
		expect(flush).toHaveBeenCalled();
	});

	it("starts and records nothing for --help", async () => {
		const run = startThisRun({ ...start, args: ["sync", "--help"] });
		await run.record(end);
		expect(createCommandRunDeps).not.toHaveBeenCalled();
		expect(recordCliRun).not.toHaveBeenCalled();
	});
});
