import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { RuntimeContext } from "../../../plugin/index.js";
import { runDoctorSecrets } from "../../doctor-secrets/index.js";
import { instanceSecretsRow } from "./instance-secrets-row.js";

vi.mock("../../doctor-secrets/index.js", () => ({ runDoctorSecrets: vi.fn() }));

const loaded = {} as unknown as LoadedConfig;
const context = {} as unknown as RuntimeContext;
const row = (id: string) => ({ id, title: id, status: "ok" as const, detail: "sends 2 of 3: A, B", problems: [] });
const report = (rows: ReturnType<typeof row>[]) => ({
	status: "ok" as const,
	rows,
	summary: { ok: rows.length, fail: 0, skip: 0 },
});

describe("instanceSecretsRow", () => {
	beforeEach(() => {
		vi.mocked(runDoctorSecrets).mockReset();
	});

	it("asks doctor secrets for the deploy rows only, silently, and keeps the instance's own", async () => {
		vi.mocked(runDoctorSecrets).mockResolvedValue(report([row("deploy-o/r - prod"), row("deploy-o/r - preview")]));
		const result = await instanceSecretsRow({ loaded, context, environment: "o/r - preview" });
		expect(result.id).toBe("deploy-o/r - preview");
		const input = vi.mocked(runDoctorSecrets).mock.calls[0]![0];
		expect(input).toMatchObject({ environments: ["prod"], only: "secrets" });
		expect(input.print?.("x")).toBeUndefined();
		expect(input).not.toHaveProperty("loader");
	});

	it("passes the loader on when it has one", async () => {
		vi.mocked(runDoctorSecrets).mockResolvedValue(report([row("deploy-e")]));
		const loader = {} as never;
		await instanceSecretsRow({ loaded, context, environment: "e", loader });
		expect(vi.mocked(runDoctorSecrets).mock.calls[0]![0]).toMatchObject({ loader });
	});

	it("is a skipped row when no deploy entry names the Environment", async () => {
		vi.mocked(runDoctorSecrets).mockResolvedValue(report([row("deploy-o/r - prod")]));
		const result = await instanceSecretsRow({ loaded, context, environment: "o/r - preview" });
		expect(result).toMatchObject({ id: "instance:secrets", status: "skip" });
		expect(result.detail).toContain("no entry for o/r - preview");
	});

	it("is a failing row when doctor secrets throws", async () => {
		vi.mocked(runDoctorSecrets).mockImplementation(async () => {
			throw new Error("no vault provider");
		});
		const result = await instanceSecretsRow({ loaded, context, environment: "e" });
		expect(result).toMatchObject({ id: "instance:secrets", status: "fail" });
		expect(result.detail).toContain("no vault provider");
	});
});
