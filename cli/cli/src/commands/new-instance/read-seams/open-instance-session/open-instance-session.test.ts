import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { appResolved, fakePorts } from "../instance-fixtures/instance.fixtures.js";
import type { InstanceSeamContext } from "../instance-seam-context/instance-seam-context.type.js";
import { openInstanceSession } from "./open-instance-session.js";

const context: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: () => undefined };

async function refusal(run: () => Promise<unknown>): Promise<ConfigError> {
	const err = await run().catch((e: unknown) => e);
	expect(err).toBeInstanceOf(ConfigError);
	return err as ConfigError;
}

describe("openInstanceSession", () => {
	it("opens the app's config and the repository root's, each with its own context and a loaded loader", async () => {
		const ports = fakePorts();
		const session = await openInstanceSession("sentinel", { ...context, dryRun: true, org: "acme" }, ports);
		expect(session.app).toBe("sentinel");
		expect(session.appContext).toMatchObject({ repoRoot: "/repo/apps/sentinel", dryRun: true, org: "acme" });
		expect(session.rootContext).toMatchObject({ repoRoot: "/repo", dryRun: true, org: "acme" });
		expect(session.appLoaded.filepath).toBe("/repo/apps/sentinel/holocron.config.ts");
		expect(session.rootLoaded.filepath).toBe("/repo/holocron.config.ts");
		expect(ports.resolveApp).toHaveBeenCalledWith("sentinel", "/repo");
		expect(ports.applyResolvedConfig).toHaveBeenCalledWith({ org: "acme" }, session.appLoaded.resolved);
		expect(session.appLoader.load).toHaveBeenCalledTimes(1);
		expect(session.rootLoader.load).toHaveBeenCalledTimes(1);
	});

	it("hands the tokens to both contexts and leaves the org out when none resolves", async () => {
		const session = await openInstanceSession(
			"sentinel",
			{ ...context, tokens: { cliToken: "t", cliTokens: { vercel: "v" } } },
			fakePorts()
		);
		expect(session.appContext).toEqual({
			repoRoot: "/repo/apps/sentinel",
			dryRun: false,
			cliToken: "t",
			cliTokens: { vercel: "v" },
		});
		expect(session.rootContext.org).toBeUndefined();
	});

	it("takes the org from the config when the flag names none", async () => {
		const ports = fakePorts({
			loadConfig: vi.fn(
				async (dir: string) => ({ filepath: dir, resolved: { ...appResolved(), org: "from-config" } }) as never
			),
		});
		const session = await openInstanceSession("sentinel", context, ports);
		expect(session.appContext.org).toBe("from-config");
	});

	it("refuses an app that is not in the workspace, listing the apps there are", async () => {
		const err = await refusal(() => openInstanceSession("nope", context, fakePorts()));
		expect(err.message).toBe('no app named "nope" in this workspace (apps: comlink, sentinel)');
	});

	it("says so when the workspace has no apps at all", async () => {
		const ports = fakePorts({ resolveApp: vi.fn(async () => ({ repoRoot: "/repo", names: [] })) });
		expect((await refusal(() => openInstanceSession("nope", context, ports))).message).toMatch(/apps: none found/);
	});

	it("refuses an app with no config of its own, with the reason when its config could not be read", async () => {
		const app = { name: "council", path: "apps/council", dir: "/repo/apps/council" };
		const bare = fakePorts({ resolveApp: vi.fn(async () => ({ repoRoot: "/repo", names: ["council"], app })) });
		expect((await refusal(() => openInstanceSession("council", context, bare))).message).toBe(
			"council has no holocron.config of its own"
		);
		const broken = fakePorts({
			resolveApp: vi.fn(async () => ({
				repoRoot: "/repo",
				names: ["council"],
				app: { ...app, configError: "boom" },
			})),
		});
		expect((await refusal(() => openInstanceSession("council", context, broken))).message).toBe(
			"council has no holocron.config of its own: boom"
		);
	});
});
