import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tokenContext = vi.hoisted(() => vi.fn());
const runStartAgent = vi.hoisted(() => vi.fn());
const createStartAgentPorts = vi.hoisted(() => vi.fn());
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("./run-start-agent/run-start-agent.js", () => ({ runStartAgent }));
vi.mock("./start-agent-ports/start-agent-ports.js", () => ({ createStartAgentPorts }));

import type { GlobalArgs } from "../global-args/index.js";
import type { StartAgentPorts, StartAgentResult } from "./run-start-agent/run-start-agent.type.js";
import { startAgent } from "./start-agent.js";

const ports = { marker: "ports" } as unknown as StartAgentPorts;
const argv = (extra: Record<string, unknown> = {}) =>
	({ cwd: "/repo", dryRun: false, token: [], "--": ["claude", "--x"], ...extra }) as unknown as GlobalArgs &
		Record<string, unknown>;
const result = (exitCode: number, status: StartAgentResult["status"] = "ok"): StartAgentResult => ({
	status,
	exitCode,
	rows: [],
});

beforeEach(() => {
	vi.clearAllMocks();
	tokenContext.mockReturnValue({ cliToken: "t" });
	createStartAgentPorts.mockReturnValue(ports);
	runStartAgent.mockResolvedValue(result(0));
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("startAgent", () => {
	it("does nothing when the --token values do not parse", async () => {
		tokenContext.mockReturnValue(null);
		await startAgent(argv());
		expect(runStartAgent).not.toHaveBeenCalled();
	});

	it("hands the program after -- and the real ports to the launcher, with only the flags that were given", async () => {
		await startAgent(argv());
		expect(createStartAgentPorts).toHaveBeenCalledWith({ cwd: "/repo", tokens: { cliToken: "t" } });
		expect(runStartAgent).toHaveBeenCalledWith({ command: ["claude", "--x"], ports });
		expect(process.exitCode).toBeUndefined();
	});

	it("passes --org and --dry-run on", async () => {
		await startAgent(argv({ org: "acme", dryRun: true }));
		expect(createStartAgentPorts).toHaveBeenCalledWith({ cwd: "/repo", tokens: { cliToken: "t" }, org: "acme" });
		expect(runStartAgent).toHaveBeenCalledWith({ command: ["claude", "--x"], ports, dryRun: true });
	});

	it("gives an empty command when nothing follows --", async () => {
		await startAgent(argv({ "--": undefined }));
		expect(runStartAgent.mock.calls[0]![0].command).toEqual([]);
	});

	it("exits with the program's own code, and 1 for a launch that was stopped", async () => {
		runStartAgent.mockResolvedValue(result(7));
		await startAgent(argv());
		expect(process.exitCode).toBe(7);
		process.exitCode = undefined;
		runStartAgent.mockResolvedValue(result(1, "fail"));
		await startAgent(argv());
		expect(process.exitCode).toBe(1);
	});

	it("uses the collaborators it is given instead of the real ones", async () => {
		const createPorts = vi.fn().mockReturnValue(ports);
		const run = vi.fn().mockResolvedValue(result(0));
		await startAgent(argv(), { createPorts, run });
		expect(createPorts).toHaveBeenCalled();
		expect(run).toHaveBeenCalled();
		expect(createStartAgentPorts).not.toHaveBeenCalled();
		expect(runStartAgent).not.toHaveBeenCalled();
	});
});
