import { describe, expect, it } from "vitest";

import { adaptersWith, exit } from "./__tests__/adapters";
import { FakeRegistryProvider } from "./__tests__/fake-registry";
import { captureIo } from "./__tests__/helpers";
import { NotFoundError, ProviderApiError } from "./domain/errors";
import { run } from "./run";

describe("run: error mapping", () => {
	const failing = (error: unknown) => {
		const registry = new FakeRegistryProvider();
		registry.getItem = async () => {
			throw error;
		};
		return adaptersWith(registry);
	};

	it("exits 3 for a NotFoundError", async () => {
		const io = captureIo();
		await expect(
			run(["ensure", "item", "a"], { adapters: failing(new NotFoundError("item", "a")), io: io.io, exit })
		).rejects.toThrow("exit 3");
		expect(io.stderr).toEqual(["error: item not found: a"]);
	});

	it("exits 4 for a ProviderApiError and prints the provider, status and body", async () => {
		const io = captureIo();
		await expect(
			run(["ensure", "item", "a"], {
				adapters: failing(new ProviderApiError("example", 500, "boom")),
				io: io.io,
				exit,
			})
		).rejects.toThrow("exit 4");
		expect(io.stderr).toEqual(["error: example API 500", "boom"]);
	});

	it("exits 1 for any other error, an Error or not", async () => {
		for (const error of [new Error("bad"), "plain"]) {
			const io = captureIo();
			await expect(run(["ensure", "item", "a"], { adapters: failing(error), io: io.io, exit })).rejects.toThrow(
				"exit 1"
			);
			expect(io.stderr[0]).toBe(`error: ${error instanceof Error ? error.message : error}`);
		}
	});

	it("exits 1 for an unknown command", async () => {
		const io = captureIo();
		await expect(run(["nope"], { adapters: adaptersWith(null), io: io.io, exit })).rejects.toThrow("exit 1");
	});

	it("builds the adapters from the environment when none are given", async () => {
		const io = captureIo();
		const saved = process.env["EXAMPLE_API_TOKEN"];
		delete process.env["EXAMPLE_API_TOKEN"];
		try {
			await run(["ensure", "item", "a"], { io: io.io, exit });
		} finally {
			if (saved !== undefined) process.env["EXAMPLE_API_TOKEN"] = saved;
		}
		expect(io.stdout[0]).toMatch(/^skipped a/);
	});
});
