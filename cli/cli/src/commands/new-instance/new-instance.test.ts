import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tokenContext = vi.hoisted(() => vi.fn());
const promptForPositionals = vi.hoisted(() => vi.fn());
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("@theholocron/kyber/prompts", () => ({ promptForPositionals }));

import type { GlobalArgs } from "../global-args/index.js";
import type { NewInstanceArgs } from "./new-instance.args.js";
import { newInstance } from "./new-instance.js";
import type { InstanceSeamContext } from "./new-instance.type.js";
import type { NewInstanceDeps, NewInstanceResult } from "./run-new-instance/run-new-instance.type.js";

const deps = { marker: "deps" } as unknown as NewInstanceDeps;
type Argv = GlobalArgs & NewInstanceArgs & Record<string, unknown>;
const argv = (extra: Partial<Argv> = {}) =>
	({ cwd: "/repo", dryRun: false, env: "preview", yes: false, app: "sentinel", token: [], ...extra }) as Argv;
const result = (status: NewInstanceResult["status"]): NewInstanceResult => ({ status, rows: [], tokens: [], left: [] });

beforeEach(() => {
	vi.clearAllMocks();
	tokenContext.mockReturnValue({ cliToken: "t" });
	promptForPositionals.mockResolvedValue(["sentinel"]);
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("newInstance", () => {
	it("does nothing when the --token values do not parse", async () => {
		tokenContext.mockReturnValue(null);
		const run = vi.fn();
		await newInstance(argv(), { createDeps: vi.fn(), run });
		expect(run).not.toHaveBeenCalled();
		expect(promptForPositionals).not.toHaveBeenCalled();
	});

	it("hands the app, the target and the seams to the orchestrator, with only the flags that were given", async () => {
		const run = vi.fn().mockResolvedValue(result("ok"));
		const createDeps = vi.fn().mockReturnValue(deps);
		await newInstance(argv(), { createDeps, run });
		expect(run).toHaveBeenCalledWith({ app: "sentinel", target: "preview", deps });
		expect(process.exitCode).toBeUndefined();
	});

	it("builds the seams from the working directory, the tokens and the organization", async () => {
		const run = vi.fn().mockResolvedValue(result("ok"));
		const createDeps = vi.fn().mockReturnValue(deps);
		await newInstance(argv({ org: "acme", dryRun: true }), { createDeps, run });
		const context = createDeps.mock.calls[0]![0] as InstanceSeamContext;
		expect(context).toMatchObject({ cwd: "/repo", dryRun: true, tokens: { cliToken: "t" }, org: "acme" });
		const spy = vi.spyOn(console, "error").mockImplementation(() => {});
		context.print("a name, never a value");
		expect(spy).toHaveBeenCalledWith("a name, never a value");
		spy.mockRestore();
	});

	it("leaves the organization out of the context when none is given", async () => {
		const createDeps = vi.fn().mockReturnValue(deps);
		await newInstance(argv(), { createDeps, run: vi.fn().mockResolvedValue(result("ok")) });
		expect(createDeps.mock.calls[0]![0]).not.toHaveProperty("org");
	});

	it("passes --yes and --dry-run through", async () => {
		const run = vi.fn().mockResolvedValue(result("ok"));
		await newInstance(argv({ yes: true, dryRun: true, env: "preview" }), { createDeps: () => deps, run });
		expect(run).toHaveBeenCalledWith({ app: "sentinel", target: "preview", deps, yes: true, dryRun: true });
	});

	it("reads the app from the prompt when the argument was left out", async () => {
		promptForPositionals.mockResolvedValue(["comlink"]);
		const run = vi.fn().mockResolvedValue(result("ok"));
		await newInstance(argv({ app: undefined }), { createDeps: () => deps, run });
		expect(run.mock.calls[0]![0]).toMatchObject({ app: "comlink" });
	});

	it.each([
		["fail", 1],
		["waiting", 1],
		["ok", undefined],
		["cancelled", undefined],
	] as const)("exits %s with %s", async (status, code) => {
		await newInstance(argv(), { createDeps: () => deps, run: vi.fn().mockResolvedValue(result(status)) });
		expect(process.exitCode).toBe(code);
	});

	it("runs the real orchestrator when no other is supplied", async () => {
		const real = vi.fn();
		vi.doMock("./run-new-instance/run-new-instance.js", () => ({ runNewInstance: real }));
		vi.resetModules();
		const fresh = await import("./new-instance.js");
		real.mockResolvedValue(result("ok"));
		await fresh.newInstance(argv(), { createDeps: () => deps });
		expect(real).toHaveBeenCalledOnce();
		vi.doUnmock("./run-new-instance/run-new-instance.js");
	});
});
