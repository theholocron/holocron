import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import { loadCredentials } from "./load-credentials.js";

const loaded = { resolved: { name: "x", providers: {} } } as unknown as LoadedConfig;

describe("loadCredentials", () => {
	it("reads the config of the folder and returns the slug of its remote", async () => {
		const load = vi.fn(async () => loaded);
		const result = await loadCredentials({
			dir: "/checkout",
			org: "acme",
			load,
			repoSlug: async () => "acme/holocron",
		});
		expect(load).toHaveBeenCalledWith("/checkout");
		expect(result).toEqual({ slug: "acme/holocron" });
	});

	it("returns no slug when the remote cannot be read", async () => {
		const result = await loadCredentials({
			dir: "/checkout",
			load: async () => loaded,
			repoSlug: async () => {
				throw new Error("no origin");
			},
		});
		expect(result).toEqual({});
	});

	it("is not an error when the folder has no config", async () => {
		const result = await loadCredentials({
			dir: "/nowhere",
			load: async () => {
				throw new Error("no config");
			},
			repoSlug: async () => "acme/holocron",
		});
		expect(result).toEqual({ slug: "acme/holocron" });
	});

	it("reads the real config and remote of a folder that has neither", async () => {
		await expect(loadCredentials({ dir: "/definitely/not/a/folder" })).resolves.toEqual({});
	});
});
