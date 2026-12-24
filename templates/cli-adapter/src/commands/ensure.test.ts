import { describe, expect, it } from "vitest";

import { adaptersWith, exit } from "../__tests__/adapters";
import { FakeRegistryProvider } from "../__tests__/fake-registry";
import { captureIo } from "../__tests__/helpers";
import { ProviderApiError } from "../domain/errors";
import { run } from "../run";
import { ensureItem } from "./ensure";

describe("ensureItem", () => {
	it("creates the item when it does not exist", async () => {
		const registry = new FakeRegistryProvider();
		const result = await ensureItem(registry, "alpha");
		expect(result.outcome).toBe("created");
		expect(registry.calls).toEqual(["get alpha", "create alpha"]);
	});

	it("is idempotent: a second run finds the item and creates nothing", async () => {
		const registry = new FakeRegistryProvider(["alpha"]);
		const result = await ensureItem(registry, "alpha");
		expect(result.outcome).toBe("exists");
		expect(registry.calls).toEqual(["get alpha"]);
	});

	it("treats a 409 on create as success when another run won the race", async () => {
		const registry = new FakeRegistryProvider();
		registry.raceOnCreate = true;
		const result = await ensureItem(registry, "alpha");
		expect(result.outcome).toBe("exists");
		expect(registry.calls).toEqual(["get alpha", "create alpha", "get alpha"]);
	});

	it("rethrows a 409 that leaves no item behind, and any other API error", async () => {
		const gone = new FakeRegistryProvider();
		gone.createItem = async () => {
			throw new ProviderApiError("fake", 409, "conflict");
		};
		await expect(ensureItem(gone, "alpha")).rejects.toMatchObject({ status: 409 });

		const broken = new FakeRegistryProvider();
		broken.getItem = async () => {
			throw new ProviderApiError("fake", 500, "boom");
		};
		await expect(ensureItem(broken, "alpha")).rejects.toMatchObject({ status: 500 });
	});
});

describe("ensure item", () => {
	it("prints what it did, in text and in JSON", async () => {
		const registry = new FakeRegistryProvider();
		const text = captureIo();
		await run(["ensure", "item", "alpha"], { adapters: adaptersWith(registry), io: text.io, exit });
		expect(text.stdout).toEqual(["✓ created alpha"]);

		const again = captureIo();
		await run(["ensure", "item", "alpha"], { adapters: adaptersWith(registry), io: again.io, exit });
		expect(again.stdout).toEqual(["• alpha already exists"]);

		const json = captureIo();
		await run(["ensure", "item", "alpha", "--json"], { adapters: adaptersWith(registry), io: json.io, exit });
		expect(JSON.parse(json.stdout[0] ?? "")).toEqual({ ok: true, outcome: "exists", id: "item_1", name: "alpha" });
	});

	it("soft-skips with exit 0 when the token is not set", async () => {
		const text = captureIo();
		await run(["ensure", "item", "alpha"], { adapters: adaptersWith(null), io: text.io, exit });
		expect(text.stdout).toEqual(["skipped alpha: EXAMPLE_API_TOKEN is not set"]);
		expect(text.stderr).toEqual([]);

		const json = captureIo();
		await run(["ensure", "item", "alpha", "--json"], { adapters: adaptersWith(null), io: json.io, exit });
		expect(JSON.parse(json.stdout[0] ?? "")).toMatchObject({ ok: true, skipped: true });
	});

	it("fails with exit 2 and a hint for the same condition under --require", async () => {
		const io = captureIo();
		await expect(
			run(["ensure", "item", "alpha", "--require"], { adapters: adaptersWith(null), io: io.io, exit })
		).rejects.toThrow("exit 2");
		expect(io.stderr.join("\n")).toMatch(/EXAMPLE_API_TOKEN[\s\S]*\.env\.example/);
	});
});
