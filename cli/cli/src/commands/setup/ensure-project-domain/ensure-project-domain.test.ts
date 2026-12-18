import { describe, expect, it, vi } from "vitest";

import type { Deployment, Dns, DnsRecordRequest } from "../../../plugin/index.js";
import type { SetupStepResult } from "../run-step/index.js";
import { ensureProjectDomain } from "./ensure-project-domain.js";

const RECORD: DnsRecordRequest = {
	zone: "example.dev",
	record: { type: "CNAME", name: "a.example.dev", content: "cname.vercel-dns.com" },
};

function setup(options: { ensureCustomDomain?: Deployment["ensureCustomDomain"]; dns?: Dns | undefined } = {}) {
	const steps: SetupStepResult[] = [];
	const deploy = { ensureCustomDomain: options.ensureCustomDomain } as unknown as Deployment;
	const dns = vi.fn(() => options.dns);
	return { steps, deploy, dns, report: (step: SetupStepResult) => steps.push(step) };
}

describe("ensureProjectDomain", () => {
	it("does nothing when the provider cannot attach a domain", async () => {
		const { steps, deploy, dns, report } = setup();
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: false, report });
		expect(steps).toEqual([]);
		expect(dns).not.toHaveBeenCalled();
	});

	it("attaches the domain and makes the record the provider hands back, with a TTL of automatic", async () => {
		const upsertRecord = vi.fn(async () => undefined);
		const ensureCustomDomain = vi.fn(async () => RECORD);
		const { steps, deploy, dns, report } = setup({ ensureCustomDomain, dns: { upsertRecord } as unknown as Dns });
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: false, report });
		expect(ensureCustomDomain).toHaveBeenCalledWith("p", "a.example.dev");
		expect(upsertRecord).toHaveBeenCalledWith("example.dev", { ...RECORD.record, ttl: 1 });
		expect(steps.map((step) => [step.capability, step.step, step.status])).toEqual([
			["deployment", "ensureCustomDomain a.example.dev", "ok"],
			["dns", "upsertRecord a.example.dev", "ok"],
		]);
	});

	it("assigns the domain to a git branch, and names the branch in the step", async () => {
		const ensureCustomDomain = vi.fn(async () => null);
		const { steps, deploy, dns, report } = setup({ ensureCustomDomain });
		await ensureProjectDomain({
			deploy,
			dns,
			project: "p",
			hostname: "a.example.dev",
			gitBranch: "main",
			dryRun: false,
			report,
		});
		expect(ensureCustomDomain).toHaveBeenCalledWith("p", "a.example.dev", { gitBranch: "main" });
		expect(steps.map((step) => step.step)).toEqual(["ensureCustomDomain a.example.dev (branch main)"]);
	});

	it("makes no record when the provider hands none back, and does not ask for the dns provider", async () => {
		const { steps, deploy, dns, report } = setup({ ensureCustomDomain: async () => null });
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: false, report });
		expect(steps.map((step) => step.step)).toEqual(["ensureCustomDomain a.example.dev"]);
		expect(dns).not.toHaveBeenCalled();
	});

	it("makes no record when there is a record but no dns provider is configured", async () => {
		const { steps, deploy, dns, report } = setup({ ensureCustomDomain: async () => RECORD, dns: undefined });
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: false, report });
		expect(steps.map((step) => step.step)).toEqual(["ensureCustomDomain a.example.dev"]);
		expect(dns).toHaveBeenCalledOnce();
	});

	it("writes nothing on a dry run: both steps are dry-run rows and neither provider is called", async () => {
		const ensureCustomDomain = vi.fn(async () => RECORD);
		const { steps, deploy, dns, report } = setup({ ensureCustomDomain });
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: true, report });
		expect(ensureCustomDomain).not.toHaveBeenCalled();
		expect(steps.map((step) => step.status)).toEqual(["dry-run"]);
	});

	it("reports a provider error as a failing step and makes no record", async () => {
		const upsertRecord = vi.fn();
		const { steps, deploy, dns, report } = setup({
			ensureCustomDomain: async () => {
				throw new Error("domain is taken");
			},
			dns: { upsertRecord } as unknown as Dns,
		});
		await ensureProjectDomain({ deploy, dns, project: "p", hostname: "a.example.dev", dryRun: false, report });
		expect(steps).toHaveLength(1);
		expect(steps[0]).toMatchObject({ status: "fail", message: expect.stringContaining("domain is taken") });
		expect(upsertRecord).not.toHaveBeenCalled();
	});
});
