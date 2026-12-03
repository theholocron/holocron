import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const newInstance = vi.hoisted(() => vi.fn());
const createNewInstanceDeps = vi.hoisted(() => vi.fn());
vi.mock("./new-instance.js", () => ({ newInstance }));
vi.mock("./create-new-instance-deps/create-new-instance-deps.js", () => ({ createNewInstanceDeps }));

import { runCommand } from "../run-command.testing.js";
import { newInstanceCommand } from "./new-instance.command.js";
import { newInstanceEntry } from "./new-instance.entry.js";

const go = (...args: string[]) => runCommand(newInstanceCommand, ["instance", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	newInstance.mockResolvedValue(undefined);
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("new instance", () => {
	it("passes the app and --env to newInstance, preview being the default", async () => {
		await go("sentinel");
		const argv = newInstance.mock.calls[0]![0] as Record<string, unknown>;
		expect(argv).toMatchObject({ app: "sentinel", env: "preview", yes: false });
	});

	it("passes --env and --yes", async () => {
		await go("sentinel", "--env", "preview", "--yes");
		expect(newInstance.mock.calls[0]![0]).toMatchObject({ app: "sentinel", env: "preview", yes: true });
	});

	it("gives newInstance the real seams' builder", async () => {
		await go("sentinel");
		expect(newInstance.mock.calls[0]![1]).toEqual({ createDeps: createNewInstanceDeps });
	});

	it("names the app as its positional in the menu, and --env as the one option it offers", () => {
		expect(newInstanceEntry.name).toBe("new instance");
		expect(newInstanceEntry.positionals.map((p) => p.key)).toEqual(["app"]);
		expect(newInstanceEntry.options?.map((o) => o.flag)).toEqual(["--env"]);
		expect(newInstanceEntry.skipOptions).toEqual(["yes"]);
	});
});
