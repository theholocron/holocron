import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { RuntimeContext } from "../../../plugin/index.js";
import { runDoctorGitHubApp } from "../../doctor-github-app/index.js";
import { instanceAppRows } from "./instance-app-rows.js";

vi.mock("../../doctor-github-app/index.js", () => ({ runDoctorGitHubApp: vi.fn() }));

const PREVIEW = { name: "Sentinel - preview", manifest: "m.json", environment: "o/r - preview" };
const PROD = { name: "Sentinel - prod", manifest: "m.json", environment: "o/r - prod" };
const loaded = { resolved: { githubApps: [PROD, PREVIEW] } } as unknown as LoadedConfig;
const context = { repoRoot: "/repo" } as unknown as RuntimeContext;
const ROW = { id: "Sentinel - preview:reachable", title: "t", status: "ok" as const, detail: "d", problems: [] };

describe("instanceAppRows", () => {
	beforeEach(() => {
		vi.mocked(runDoctorGitHubApp).mockReset();
	});

	it("runs doctor github-app over only the instance's entry, silently, and returns its rows", async () => {
		vi.mocked(runDoctorGitHubApp).mockResolvedValue({
			status: "ok",
			rows: [ROW],
			summary: { ok: 1, fail: 0, skip: 0 },
		});
		const rows = await instanceAppRows({ loaded, context, instanceName: "Sentinel - preview" });
		expect(rows).toEqual([ROW]);
		const input = vi.mocked(runDoctorGitHubApp).mock.calls[0]![0];
		expect(input.loaded.resolved.githubApps).toEqual([PREVIEW]);
		expect(input.print?.("anything")).toBeUndefined();
		expect(input).not.toHaveProperty("loader");
		expect(input).not.toHaveProperty("api");
	});

	it("passes the loader, manifest reader, API and clock on when it has them", async () => {
		vi.mocked(runDoctorGitHubApp).mockResolvedValue({
			status: "ok",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 0 },
		});
		const seams = {
			loader: {} as never,
			readManifest: () => "{}",
			api: { getApp: vi.fn(), listAppInstallations: vi.fn() } as never,
			now: () => 1,
		};
		await instanceAppRows({ loaded, context, instanceName: "Sentinel - preview", ...seams });
		expect(vi.mocked(runDoctorGitHubApp).mock.calls[0]![0]).toMatchObject(seams);
	});

	it("is a skipped row when githubApps has no entry of that name, and runs nothing", async () => {
		const rows = await instanceAppRows({ loaded, context, instanceName: "Nope" });
		expect(rows).toEqual([expect.objectContaining({ id: "instance:github-app", status: "skip" })]);
		expect(rows[0]!.detail).toContain("no entry named Nope");
		expect(runDoctorGitHubApp).not.toHaveBeenCalled();
	});

	it("is a skipped row when the config declares no githubApps at all", async () => {
		const rows = await instanceAppRows({
			loaded: { resolved: {} } as unknown as LoadedConfig,
			context,
			instanceName: "X",
		});
		expect(rows[0]).toMatchObject({ status: "skip" });
	});

	it("is a failing row when the doctor throws", async () => {
		vi.mocked(runDoctorGitHubApp).mockImplementation(async () => {
			throw new Error("no vault");
		});
		const rows = await instanceAppRows({ loaded, context, instanceName: "Sentinel - preview" });
		expect(rows).toEqual([expect.objectContaining({ id: "instance:github-app", status: "fail" })]);
		expect(rows[0]!.detail).toContain("no vault");
	});
});
