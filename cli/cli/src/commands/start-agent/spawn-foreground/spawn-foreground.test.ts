import { describe, expect, it } from "vitest";

import { spawnForeground } from "./spawn-foreground.js";

const node = process.execPath;

describe("spawnForeground", () => {
	it("resolves with the program's exit code", async () => {
		await expect(spawnForeground(node, ["-e", "process.exit(3)"], {})).resolves.toBe(3);
		await expect(spawnForeground(node, ["-e", "process.exit(0)"], {})).resolves.toBe(0);
	});

	it("gives the program exactly the environment it is handed, not this process's", async () => {
		// Exits 0 only when its own variable is there and this process's `HOME`, which the test did not pass, is not.
		const script = "process.exit(process.env.AGENT_TEST === '1' && process.env.HOME === undefined ? 0 : 9)";
		await expect(spawnForeground(node, ["-e", script], { AGENT_TEST: "1" })).resolves.toBe(0);
	});

	it("rejects when the program cannot be started", async () => {
		await expect(spawnForeground("/no/such/program", [], {})).rejects.toThrow(/ENOENT/);
	});

	it("passes a signal on to the program, and reports 128 plus its number when the signal ended it", async () => {
		const before = process.listenerCount("SIGHUP");
		const running = spawnForeground(node, ["-e", "setInterval(() => {}, 1000)"], {});
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(process.listenerCount("SIGHUP")).toBe(before + 1);
		process.emit("SIGHUP");
		await expect(running).resolves.toBe(129);
	});

	it("stops forwarding once the program has ended", async () => {
		const before = ["SIGINT", "SIGTERM", "SIGHUP"].map((signal) => process.listenerCount(signal as NodeJS.Signals));
		await spawnForeground(node, ["-e", "process.exit(0)"], {});
		const after = ["SIGINT", "SIGTERM", "SIGHUP"].map((signal) => process.listenerCount(signal as NodeJS.Signals));
		expect(after).toEqual(before);
	});

	it("stops forwarding when the program could not be started either", async () => {
		const before = process.listenerCount("SIGINT");
		await spawnForeground("/no/such/program", [], {}).catch(() => undefined);
		expect(process.listenerCount("SIGINT")).toBe(before);
	});
});
