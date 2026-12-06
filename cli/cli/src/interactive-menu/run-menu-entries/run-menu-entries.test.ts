import { beforeEach, describe, expect, it, vi } from "vitest";

const loadTasksConfigMock = vi.fn();
vi.mock("@theholocron/astromech/config", () => ({
	loadTasksConfig: (...args: unknown[]) => loadTasksConfigMock(...args),
}));

const runnableTasksMock = vi.fn();
const createAstromechMock = vi.fn();
vi.mock("@theholocron/astromech", async (importOriginal) => ({
	...(await importOriginal<typeof import("@theholocron/astromech")>()),
	createAstromech: (...args: unknown[]) => createAstromechMock(...args),
}));

const { TASKS } = await import("@theholocron/astromech");
const { buildRunMenuEntries, listRunnableTasks } = await import("./index.js");

describe("listRunnableTasks", () => {
	beforeEach(() => {
		loadTasksConfigMock.mockReset();
		createAstromechMock.mockReset();
		runnableTasksMock.mockReset();
		createAstromechMock.mockReturnValue({ runnableTasks: runnableTasksMock });
	});

	it("delegates to Astromech.runnableTasks(), passing the resolved config through", async () => {
		loadTasksConfigMock.mockResolvedValue({ tasks: ["test:unit", "lint:code"] });
		runnableTasksMock.mockReturnValue(["test:unit", "lint:code"]);
		const tasks = await listRunnableTasks({ cwd: "/repo" });
		expect(tasks).toEqual(["test:unit", "lint:code"]);
		expect(createAstromechMock).toHaveBeenCalledWith(
			expect.objectContaining({
				cwd: "/repo",
				config: { tasks: ["test:unit", "lint:code"] },
			})
		);
	});

	it("falls back to process.cwd() when argv.cwd isn't a string", async () => {
		loadTasksConfigMock.mockResolvedValue({});
		runnableTasksMock.mockReturnValue([]);
		await listRunnableTasks({});
		expect(loadTasksConfigMock).toHaveBeenCalledWith(process.cwd());
	});

	it("resolves to an empty list (never throws) when loadTasksConfig rejects", async () => {
		loadTasksConfigMock.mockRejectedValue(new Error("no config file"));
		runnableTasksMock.mockReturnValue([]);
		const tasks = await listRunnableTasks({ cwd: "/repo" });
		expect(tasks).toEqual([]);
		expect(createAstromechMock).toHaveBeenCalledWith(expect.objectContaining({ cwd: "/repo", config: undefined }));
	});
});

/** The names of the suite group headers (`run lint`), not their leaves. */
const groupNames = (entries: { name: string }[]) =>
	entries.filter((e) => e.name.split(" ").length === 2).map((e) => e.name);

describe("buildRunMenuEntries", () => {
	it("returns [] for an empty task list", () => {
		expect(buildRunMenuEntries([])).toEqual([]);
	});

	it("groups a suite's tasks under a leading `(run it)` group entry plus one leaf per task", () => {
		const entries = buildRunMenuEntries(["lint:code", "lint:markdown"]);
		expect(entries.map((e) => e.name)).toEqual(["run lint", "run lint code", "run lint markdown"]);
		expect(entries[0]).toMatchObject({ spawnArgs: ["run", "lint"], supportsDryRun: true });
		expect(entries[1]).toMatchObject({ spawnArgs: ["run", "lint:code"] });
		expect(entries[2]).toMatchObject({ spawnArgs: ["run", "lint:markdown"] });
	});

	it("still emits a group header for a suite with exactly one task", () => {
		const entries = buildRunMenuEntries(["measure:bundle"]);
		expect(entries.map((e) => e.name)).toEqual(["run measure", "run measure bundle"]);
		expect(entries[1]).toMatchObject({ spawnArgs: ["run", "measure:bundle"] });
	});

	it("gives a flat task id no group header, just a bare leaf", () => {
		const entries = buildRunMenuEntries(["typecheck"]);
		expect(entries.map((e) => e.name)).toEqual(["run typecheck"]);
		expect(entries[0]).toMatchObject({ spawnArgs: ["run", "typecheck"] });
	});

	it("orders suite groups per RUN_MENU_SUITE_ORDER, not input order", () => {
		const entries = buildRunMenuEntries(["validate:specs", "test:unit", "lint:code", "scan:secrets"]);
		expect(groupNames(entries)).toEqual(["run lint", "run test", "run scan", "run validate"]);
	});

	it("sorts an unrecognized suite and flat ids after every known suite, keeping first-seen order", () => {
		const entries = buildRunMenuEntries(["zzz:custom", "build", "aaa:custom", "test:unit"]);
		expect(entries.map((e) => e.name)).toEqual([
			"run test",
			"run test unit",
			"run zzz",
			"run zzz custom",
			"run build",
			"run aaa",
			"run aaa custom",
		]);
	});

	it("leaves no registry task out of the menu", () => {
		const entries = buildRunMenuEntries(Object.keys(TASKS));
		const reachable = new Set(entries.flatMap((e) => e.spawnArgs?.slice(1) ?? []));
		for (const id of Object.keys(TASKS)) expect(reachable).toContain(id);
		// every entry's name is unique, so none shadows another
		expect(new Set(entries.map((e) => e.name)).size).toBe(entries.length);
	});

	it("groups every registry suite under a named position, never the old dotted namespaces", () => {
		const entries = buildRunMenuEntries(Object.keys(TASKS));
		const suites = new Set(Object.values(TASKS).flatMap((t) => (t.suite ? [t.suite] : [])));
		for (const suite of suites) expect(groupNames(entries)).toContain(`run ${suite}`);
		expect(entries.some((e) => e.name.includes("."))).toBe(false);
	});
});
