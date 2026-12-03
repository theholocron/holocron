import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runDoctorAgent = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./doctor-agent.js", () => ({ runDoctorAgent }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { doctorAgentCommand } from "./doctor-agent.command.js";
import { doctorAgentEntry } from "./doctor-agent.entry.js";

const run = () => (doctorAgentCommand.handler as (a: never) => Promise<void>)({ cwd: "/repo" } as never);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runDoctorAgent.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("doctor agent command", () => {
	it("runs the check with the loaded config, the tokens given and the resolved organization", async () => {
		await run();
		expect(runDoctorAgent.mock.calls[0]![0]).toEqual({
			loaded: { resolved: { org: "acme" }, filepath: "/x" },
			context: { repoRoot: "/repo", cliToken: "t", org: "acme" },
		});
		expect(process.exitCode).toBeUndefined();
	});

	it("does nothing when the --token values do not parse", async () => {
		tokenContext.mockReturnValue(null);
		await run();
		expect(runDoctorAgent).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure, but not on a skip", async () => {
		runDoctorAgent.mockResolvedValue({ status: "skip" });
		await run();
		expect(process.exitCode).toBeUndefined();
		runDoctorAgent.mockResolvedValue({ status: "fail" });
		await run();
		expect(process.exitCode).toBe(1);
	});

	it("is a read-only menu entry under doctor", () => {
		expect(doctorAgentEntry).toMatchObject({ name: "doctor agent", supportsDryRun: false });
	});
});
