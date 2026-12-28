import { describe, expect, it, vi } from "vitest";

import { COMMAND_REGISTRY } from "../../interactive-menu/command-catalog/index.js";
import { CARDINALITY } from "../../plugin/capabilities/index.js";
import { COMMAND_CONTEXTS } from "../contexts/contexts.js";
import { DEEP_CHECKS } from "./deep-checks.js";
import { NO_DEEP_CHECK } from "./no-deep-check.js";

const runDoctorNotifications = vi.hoisted(() => vi.fn());
vi.mock("../doctor-notifications/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-notifications/index.js")>()),
	runDoctorNotifications,
}));

const runDoctorRepo = vi.hoisted(() => vi.fn());
vi.mock("../doctor-repo/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-repo/index.js")>()),
	runDoctorRepo,
}));

const runDoctorSecrets = vi.hoisted(() => vi.fn());
vi.mock("../doctor-secrets/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-secrets/index.js")>()),
	runDoctorSecrets,
}));

const runDoctorEnvironments = vi.hoisted(() => vi.fn());
vi.mock("../doctor-environments/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-environments/index.js")>()),
	runDoctorEnvironments,
}));

const runDoctorDns = vi.hoisted(() => vi.fn());
vi.mock("../doctor-dns/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-dns/index.js")>()),
	runDoctorDns,
}));

const runDoctorProject = vi.hoisted(() => vi.fn());
vi.mock("../doctor-project/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-project/index.js")>()),
	runDoctorProject,
}));

const runDoctorNative = vi.hoisted(() => vi.fn());
vi.mock("../doctor-native/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-native/index.js")>()),
	runDoctorNative,
}));

const runDoctorFlags = vi.hoisted(() => vi.fn());
vi.mock("../doctor-flags/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-flags/index.js")>()),
	runDoctorFlags,
}));

const runDoctorCi = vi.hoisted(() => vi.fn());
vi.mock("../doctor-ci/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-ci/index.js")>()),
	runDoctorCi,
}));

const runDoctorReleases = vi.hoisted(() => vi.fn());
vi.mock("../doctor-releases/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-releases/index.js")>()),
	runDoctorReleases,
}));

describe("the project entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const project = DEEP_CHECKS.find((c) => c.name === "project")!;

	it("compares the projects capability and reports the run's status and counts", async () => {
		expect(project.capability).toBe("projects");
		runDoctorProject.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 1 } });
		expect(await project.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 1 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorProject.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `projects` provider is configured",
		});
		expect(await project.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `projects` provider is configured",
		});
	});
});

const runDoctorGitHubApp = vi.hoisted(() => vi.fn());
vi.mock("../doctor-github-app/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-github-app/index.js")>()),
	runDoctorGitHubApp,
}));

describe("the github-app entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const app = DEEP_CHECKS.find((c) => c.name === "github-app")!;

	it("compares the vault capability and reports the run's status and counts", async () => {
		expect(app.capability).toBe("vault");
		runDoctorGitHubApp.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 0 } });
		expect(await app.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 0 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorGitHubApp.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `githubApps` are declared",
		});
		expect(await app.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `githubApps` are declared",
		});
	});
});

const runDoctorLogs = vi.hoisted(() => vi.fn());
vi.mock("../doctor-logs/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-logs/index.js")>()),
	runDoctorLogs,
}));

const runDoctorAgent = vi.hoisted(() => vi.fn());
vi.mock("../doctor-agent/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-agent/index.js")>()),
	runDoctorAgent,
}));

describe("the agent entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const agent = DEEP_CHECKS.find((c) => c.name === "agent")!;

	it("reads an Environment through the vault and reports the run's status and counts", async () => {
		expect(agent.capability).toBe("vault");
		runDoctorAgent.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 3, fail: 1, skip: 1 } });
		expect(await agent.run(input)).toEqual({ status: "fail", summary: { ok: 3, fail: 1, skip: 1 } });
	});

	it("carries the reason a machine with no agent set up was skipped", async () => {
		runDoctorAgent.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no token file",
		});
		expect(await agent.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no token file",
		});
	});
});

const runDoctorTokens = vi.hoisted(() => vi.fn());
vi.mock("../doctor-tokens/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-tokens/index.js")>()),
	runDoctorTokens,
}));

describe("the tokens entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const tokens = DEEP_CHECKS.find((c) => c.name === "tokens")!;

	it("reads the Environments through the vault and reports the run's status and counts", async () => {
		expect(tokens.capability).toBe("vault");
		runDoctorTokens.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 3, fail: 1, skip: 2 } });
		expect(await tokens.run(input)).toEqual({ status: "fail", summary: { ok: 3, fail: 1, skip: 2 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorTokens.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no plugin declares a token layer",
		});
		expect(await tokens.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no plugin declares a token layer",
		});
	});
});

const runDoctorWiki = vi.hoisted(() => vi.fn());
vi.mock("../doctor-wiki/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-wiki/index.js")>()),
	runDoctorWiki,
}));

describe("the wiki entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const wiki = DEEP_CHECKS.find((c) => c.name === "wiki")!;

	it("compares the wiki capability and reports the run's status and counts", async () => {
		expect(wiki.capability).toBe("wiki");
		runDoctorWiki.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 3, fail: 1, skip: 1 } });
		expect(await wiki.run(input)).toEqual({ status: "fail", summary: { ok: 3, fail: 1, skip: 1 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorWiki.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `wiki` provider is configured",
		});
		expect(await wiki.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `wiki` provider is configured",
		});
	});
});

const runDoctorErrors = vi.hoisted(() => vi.fn());
vi.mock("../doctor-errors/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-errors/index.js")>()),
	runDoctorErrors,
}));

describe("the errors entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const errors = DEEP_CHECKS.find((c) => c.name === "errors")!;

	it("compares the errors capability and reports the run's status and counts", async () => {
		expect(errors.capability).toBe("errors");
		runDoctorErrors.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 3, fail: 1, skip: 1 } });
		expect(await errors.run(input)).toEqual({ status: "fail", summary: { ok: 3, fail: 1, skip: 1 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorErrors.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `errors` provider is configured",
		});
		expect(await errors.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `errors` provider is configured",
		});
	});
});

const runDoctorWorkers = vi.hoisted(() => vi.fn());
vi.mock("../doctor-workers/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-workers/index.js")>()),
	runDoctorWorkers,
}));

describe("the workers entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const workers = DEEP_CHECKS.find((c) => c.name === "workers")!;

	it("compares the workers capability and reports the run's status and counts", async () => {
		expect(workers.capability).toBe("workers");
		runDoctorWorkers.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 3, fail: 1, skip: 1 } });
		expect(await workers.run(input)).toEqual({ status: "fail", summary: { ok: 3, fail: 1, skip: 1 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorWorkers.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `deployment` provider is configured",
		});
		expect(await workers.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `deployment` provider is configured",
		});
	});
});

describe("the logs entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const logs = DEEP_CHECKS.find((c) => c.name === "logs")!;

	it("compares the logs capability and reports the run's status and counts", async () => {
		expect(logs.capability).toBe("logs");
		runDoctorLogs.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 2 } });
		expect(await logs.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 2 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorLogs.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `logs` provider is configured",
		});
		expect(await logs.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `logs` provider is configured",
		});
	});
});

describe("the ci entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const ci = DEEP_CHECKS.find((c) => c.name === "ci")!;

	it("reports the run's status and counts", async () => {
		runDoctorCi.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 4, fail: 0, skip: 0 } });
		expect(await ci.run(input)).toEqual({ status: "ok", summary: { ok: 4, fail: 0, skip: 0 } });
	});

	it("runs the hosted-file rows (--remote) but not the org scan", async () => {
		runDoctorCi.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 0 } });
		await ci.run(input);
		expect(runDoctorCi).toHaveBeenLastCalledWith(expect.objectContaining({ remote: true }));
		expect(runDoctorCi.mock.lastCall![0]).not.toHaveProperty("scan");
	});

	it("reports a failure", async () => {
		runDoctorCi.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 1 } });
		expect(await ci.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 1 } });
	});
});

describe("the releases entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const releases = DEEP_CHECKS.find((c) => c.name === "releases")!;

	it("reports the run's status and counts", async () => {
		runDoctorReleases.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 1, fail: 1, skip: 0 } });
		expect(await releases.run(input)).toEqual({ status: "fail", summary: { ok: 1, fail: 1, skip: 0 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorReleases.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no release tags to check",
		});
		expect(await releases.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no release tags to check",
		});
	});
});

describe("every capability has a deep check or a listed reason", () => {
	const capabilities = Object.keys(CARDINALITY);
	const checked = new Set<string>(DEEP_CHECKS.map((c) => c.capability));
	const listed = Object.keys(NO_DEEP_CHECK);

	it.each(capabilities)("`%s` is in DEEP_CHECKS or NO_DEEP_CHECK", (capability) => {
		expect(checked.has(capability) || listed.includes(capability)).toBe(true);
	});

	it.each(capabilities)("`%s` is not in both", (capability) => {
		expect(checked.has(capability) && listed.includes(capability)).toBe(false);
	});

	it.each(listed)("NO_DEEP_CHECK entry `%s` is a capability with no check and gives a reason", (capability) => {
		expect(capabilities).toContain(capability);
		expect(checked.has(capability)).toBe(false);
		expect((NO_DEEP_CHECK as Record<string, string>)[capability]).toMatch(/\S/);
	});
});

describe("DEEP_CHECKS", () => {
	it("has a unique name per check", () => {
		const names = DEEP_CHECKS.map((c) => c.name);
		expect(new Set(names).size).toBe(names.length);
	});

	it.each(DEEP_CHECKS.map((c) => c.name))(
		"`doctor %s` has a COMMAND_CONTEXTS and a COMMAND_REGISTRY entry",
		(name) => {
			expect(Object.keys(COMMAND_CONTEXTS)).toContain(`doctor ${name}`);
			expect(COMMAND_REGISTRY.map((e) => e.name)).toContain(`doctor ${name}`);
		}
	);

	it.each(DEEP_CHECKS.map((c) => c.name))("`doctor %s` registers a subcommand named after it", (name) => {
		const check = DEEP_CHECKS.find((c) => c.name === name)!;
		expect(String(check.command.command)).toMatch(new RegExp(`^${name}\\b`));
	});
});

const runDoctorMonitoring = vi.hoisted(() => vi.fn());
vi.mock("../doctor-monitoring/index.js", async (importActual) => ({
	...(await importActual<typeof import("../doctor-monitoring/index.js")>()),
	runDoctorMonitoring,
}));

describe("the monitoring entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const monitoring = DEEP_CHECKS.find((c) => c.name === "monitoring")!;

	it("reports the run's status and counts", async () => {
		runDoctorMonitoring.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 0 } });
		expect(await monitoring.run(input)).toEqual({ status: "ok", summary: { ok: 1, fail: 0, skip: 0 } });
	});

	it("carries the reason every row was skipped", async () => {
		runDoctorMonitoring.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "provider does not implement listChecks",
		});
		expect(await monitoring.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "provider does not implement listChecks",
		});
	});
});

describe("the secrets entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const secrets = DEEP_CHECKS.find((c) => c.name === "secrets")!;

	it("reports the run's status and counts", async () => {
		runDoctorSecrets.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 1 } });
		expect(await secrets.run(input)).toEqual({ status: "ok", summary: { ok: 1, fail: 0, skip: 1 } });
	});

	it("carries the reason every row was skipped", async () => {
		runDoctorSecrets.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no secrets provider",
		});
		expect(await secrets.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no secrets provider",
		});
	});
});

describe("the environments entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const environments = DEEP_CHECKS.find((c) => c.name === "environments")!;

	it("reports the run's status and counts", async () => {
		runDoctorEnvironments.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 1 } });
		expect(await environments.run(input)).toEqual({ status: "ok", summary: { ok: 1, fail: 0, skip: 1 } });
	});

	it("carries the reason every row was skipped", async () => {
		runDoctorEnvironments.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no environments provider",
		});
		expect(await environments.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no environments provider",
		});
	});
});

describe("the dns entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const dns = DEEP_CHECKS.find((c) => c.name === "dns")!;

	it("reports the run's status and counts", async () => {
		runDoctorDns.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 1 } });
		expect(await dns.run(input)).toEqual({ status: "ok", summary: { ok: 1, fail: 0, skip: 1 } });
	});

	it("carries the reason every row was skipped", async () => {
		runDoctorDns.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no dns provider",
		});
		expect(await dns.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no dns provider",
		});
	});
});

describe("the repo entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const repo = DEEP_CHECKS.find((c) => c.name === "repo")!;

	it("reports the run's status and counts", async () => {
		runDoctorRepo.mockResolvedValue({ status: "ok", rows: [], summary: { ok: 1, fail: 0, skip: 1 } });
		expect(await repo.run(input)).toEqual({ status: "ok", summary: { ok: 1, fail: 0, skip: 1 } });
	});

	it("carries the reason every row was skipped", async () => {
		runDoctorRepo.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no source provider",
		});
		expect(await repo.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no source provider",
		});
	});
});

describe("the notifications entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const notifications = DEEP_CHECKS.find((c) => c.name === "notifications")!;

	it("reports the run's status and counts, naming pass as ok", async () => {
		runDoctorNotifications.mockResolvedValue({ status: "ok", checks: [], summary: { pass: 3, fail: 0, skip: 1 } });
		expect(await notifications.run(input)).toEqual({ status: "ok", summary: { ok: 3, fail: 0, skip: 1 } });
	});

	it("runs without posting anything", async () => {
		runDoctorNotifications.mockResolvedValue({ status: "ok", checks: [], summary: { pass: 1, fail: 0, skip: 0 } });
		await notifications.run(input);
		expect(runDoctorNotifications).toHaveBeenLastCalledWith(expect.objectContaining({ builtOnly: true }));
	});

	it("is a skip, with the reason, when the run could not verify anything", async () => {
		runDoctorNotifications.mockResolvedValue({
			status: "fail",
			checks: [],
			summary: { pass: 0, fail: 1, skip: 0 },
			message: "no notifications provider configured",
		});
		expect(await notifications.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no notifications provider configured",
		});
	});
});

describe("the flags entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const flags = DEEP_CHECKS.find((c) => c.name === "flags")!;

	it("compares the flags capability and reports the run's status and counts", async () => {
		expect(flags.capability).toBe("flags");
		runDoctorFlags.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 0 } });
		expect(await flags.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 0 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorFlags.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `flags` provider is configured",
		});
		expect(await flags.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `flags` provider is configured",
		});
	});
});

describe("the native entry", () => {
	const input = { loaded: {} as never, context: {} as never };
	const native = DEEP_CHECKS.find((c) => c.name === "native")!;

	it("compares the native capability and reports the run's status and counts", async () => {
		expect(native.capability).toBe("native");
		runDoctorNative.mockResolvedValue({ status: "fail", rows: [], summary: { ok: 2, fail: 1, skip: 0 } });
		expect(await native.run(input)).toEqual({ status: "fail", summary: { ok: 2, fail: 1, skip: 0 } });
	});

	it("carries the reason nothing was checked", async () => {
		runDoctorNative.mockResolvedValue({
			status: "skip",
			rows: [],
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `native` provider is configured",
		});
		expect(await native.run(input)).toEqual({
			status: "skip",
			summary: { ok: 0, fail: 0, skip: 1 },
			reason: "no `native` provider is configured",
		});
	});
});
