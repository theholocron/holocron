import { describe, expect, it, vi } from "vitest";

import type { PluginLoader, Vault } from "../../../plugin/index.js";
import { circleciRows } from "./circleci-rows.js";

const ENTRY = { environment: "ci", scope: "circleci", keys: ["STATUS", "OTHER"] };

const vaultWith = (held: Record<string, string>) =>
	({ providerName: "1password", readEnvironment: vi.fn(async () => held) }) as unknown as Vault;

function loaderWith(listSecrets: () => Promise<string[]>) {
	const loadNamedCapability = vi.fn(async () => ({ listSecrets }));
	return { loader: { loadNamedCapability } as unknown as PluginLoader, loadNamedCapability };
}

const found = (names: string[]) => loaderWith(async () => names);

describe("circleciRows", () => {
	it("makes no row without a circleci entry", async () => {
		const { loader } = found([]);
		expect(await circleciRows(loader, [{ environment: "ci", keys: ["A"] }], vaultWith({}))).toEqual([]);
	});

	it("is ok when every name the vault holds exists, and says which are not made yet", async () => {
		const { loader, loadNamedCapability } = found(["STATUS"]);
		const [row] = await circleciRows(loader, [ENTRY], vaultWith({ STATUS: "v", OTHER: "  " }));
		expect(row).toMatchObject({ status: "ok", detail: "1 of 1 exist; not in the vault environment yet: OTHER" });
		expect(loadNamedCapability).toHaveBeenCalledWith("circleci", {}, "secrets");
	});

	it("fails for a name the vault holds and CircleCI does not, without showing a value", async () => {
		const { loader } = found([]);
		const [row] = await circleciRows(loader, [ENTRY], vaultWith({ STATUS: "secret-value", OTHER: "v" }));
		expect(row).toMatchObject({ status: "fail", problems: ["missing variable STATUS", "missing variable OTHER"] });
		expect(JSON.stringify(row)).not.toContain("secret-value");
	});

	it("skips, calling nobody, while the vault holds none of the names", async () => {
		const { loader, loadNamedCapability } = found([]);
		const [row] = await circleciRows(loader, [ENTRY], vaultWith({}));
		expect(row).toMatchObject({
			status: "skip",
			detail: "nothing to look for; not in the vault environment yet: STATUS, OTHER",
		});
		expect(loadNamedCapability).not.toHaveBeenCalled();
	});

	it("counts a name one entry's environment holds as made", async () => {
		const { loader } = found(["STATUS"]);
		const vault = {
			providerName: "1password",
			readEnvironment: async (env: string): Promise<Record<string, string>> =>
				env === "ci" ? { STATUS: "v" } : {},
		} as unknown as Vault;
		const [row] = await circleciRows(
			loader,
			[
				{ environment: "ci", scope: "circleci", keys: ["STATUS"] },
				{ environment: "prod", scope: "circleci", keys: ["STATUS"] },
			],
			vault
		);
		expect(row).toMatchObject({ status: "ok", detail: "1 of 1 exist" });
	});

	it("skips with the reason when the vault cannot be read", async () => {
		const { loader } = found([]);
		const none = await circleciRows(loader, [ENTRY], { why: "no vault" });
		const cannot = await circleciRows(loader, [ENTRY], { providerName: "x" } as unknown as Vault);
		const refused = await circleciRows(loader, [ENTRY], {
			providerName: "x",
			readEnvironment: async () => {
				throw new Error("no session");
			},
		} as unknown as Vault);
		const auth = Object.assign(new Error("no op token"), { name: "AuthError" });
		const noToken = await circleciRows(loader, [ENTRY], {
			providerName: "x",
			readEnvironment: async () => {
				throw auth;
			},
		} as unknown as Vault);
		expect([none, cannot, refused, noToken].map(([row]) => [row!.status, row!.detail])).toEqual([
			["skip", "no vault"],
			["skip", "vault provider (x) cannot list an environment's keys"],
			["skip", "could not read vault environment ci: no session"],
			["skip", "no op token"],
		]);
	});

	it("skips without a CircleCI token and fails on any other error", async () => {
		const vault = vaultWith({ STATUS: "v" });
		const auth = Object.assign(new Error("no CircleCI token found"), { name: "AuthError" });
		const missing = loaderWith(async () => {
			throw auth;
		});
		const broken = loaderWith(async () => {
			throw new Error("CircleCI GET /envvar → 404");
		});
		expect((await circleciRows(missing.loader, [ENTRY], vault))[0]).toMatchObject({ status: "skip" });
		expect((await circleciRows(broken.loader, [ENTRY], vault))[0]).toMatchObject({
			status: "fail",
			detail: "CircleCI GET /envvar → 404",
		});
	});
});
