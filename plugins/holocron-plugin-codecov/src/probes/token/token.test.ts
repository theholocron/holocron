import type { Coverage, CoverageTokenCheck, ProbeRow } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { parseTokenArgs } from "./parse-token-args.js";
import { tokenProbe } from "./token.js";

const UPLOAD = "HOLOCRON_CODECOV_UPLOAD_TOKEN";
const API = "HOLOCRON_CODECOV_API_TOKEN";

async function check(
	result: CoverageTokenCheck | Error,
	over: {
		args?: string[];
		repo?: string | undefined | null;
		cliToken?: string;
		token?: () => string;
	} = {}
) {
	const rows: ProbeRow[] = [];
	const secrets: Array<string | undefined> = [];
	const asked: Array<string | undefined> = [];
	const probe = tokenProbe({
		token: over.token ?? (() => "upload-secret"),
		coverage: (apiToken) => {
			asked.push(apiToken);
			return {
				key: "coverage",
				providerName: "codecov",
				checkToken: async () => {
					if (result instanceof Error) throw result;
					return result;
				},
			} satisfies Coverage;
		},
		uploadTokenName: UPLOAD,
		apiTokenName: API,
		cliToken: over.cliToken,
		repo: over.repo === null ? undefined : (over.repo ?? "theholocron/holocron"),
	});
	await probe.run({
		...(over.args ? { args: over.args } : {}),
		dryRun: false,
		say: (r) => void rows.push(r),
		secret: (v) => void secrets.push(v),
		write: async () => undefined,
		cleanup: () => {},
	});
	return { rows, secrets, asked, probe };
}

const row = (rows: ProbeRow[], label: string) => rows.find((r) => r.label === label);
const api = (over: Parameters<typeof check>[1] = {}) => ({
	...over,
	args: ["--token-name", API, ...(over.args ?? [])],
	cliToken: "api-secret",
});

describe("token probe, upload token", () => {
	it("only reads, accepts another token, and never prints the token", async () => {
		const { probe, secrets, rows } = await check({ outcome: "accepted" });
		expect(probe.writes).toBe(false);
		expect(probe.acceptsToken).toBe(true);
		expect(secrets).toEqual(["upload-secret"]);
		expect(JSON.stringify(rows)).not.toContain("upload-secret");
	});

	it("says it is set and cannot be checked, and never asks the REST API", async () => {
		const { rows, asked } = await check(new Error("must not be called"), { args: ["--token-name", UPLOAD] });
		expect(asked).toEqual([]);
		expect(rows.some((r) => r.status === "fail")).toBe(false);
		expect(rows).toEqual([
			{ status: "ok", label: "token", detail: "set" },
			{
				status: "info",
				label: "Codecov API",
				detail: expect.stringMatching(/upload token.*cannot be checked/),
			},
			{
				status: "info",
				label: "permissions",
				detail: "Codecov has no permission model and reports none, so they are not checked",
			},
		]);
	});

	it("treats a probe with no token name as the upload token", async () => {
		const { asked, rows } = await check({ outcome: "refused", status: 401 });
		expect(asked).toEqual([]);
		expect(row(rows, "Codecov API")?.status).toBe("info");
	});

	it("fails when no upload token is set, naming why", async () => {
		const { rows } = await check(
			{ outcome: "accepted" },
			{
				token: () => {
					throw new Error("no Codecov upload token found");
				},
			}
		);
		expect(rows).toEqual([{ status: "fail", label: "token", detail: "no Codecov upload token found" }]);
	});

	it("fails with the text of a thrown non-Error when there is no token", async () => {
		const { rows } = await check(
			{ outcome: "accepted" },
			{
				token: () => {
					throw "odd";
				},
			}
		);
		expect(rows[0]).toMatchObject({ status: "fail", detail: "odd" });
	});

	it("accepts the layer that holds the token, and describes one it is not declared for", async () => {
		const ci = await check({ outcome: "accepted" }, { args: ["--layer", "ci", "--token-name", UPLOAD] });
		expect(row(ci.rows, "ci")).toMatchObject({ status: "ok" });
		const local = await check({ outcome: "accepted" }, { args: ["--layer=local"] });
		expect(row(local.rows, "local")).toMatchObject({ status: "info" });
	});

	it("does not check a token that is not one of the plugin's", async () => {
		const { rows, secrets } = await check({ outcome: "accepted" }, { args: ["--token-name", "OTHER"] });
		expect(rows).toEqual([expect.objectContaining({ status: "info", label: "OTHER" })]);
		expect(secrets).toEqual([]);
	});
});

describe("token probe, API token", () => {
	it("is ok when Codecov answers, asks with the API token and keeps it out of the rows", async () => {
		const { rows, asked, secrets } = await check({ outcome: "accepted", repoPrivate: true }, api());
		expect(asked).toEqual(["api-secret"]);
		expect(secrets).toEqual(["api-secret"]);
		expect(row(rows, "Codecov API")).toMatchObject({
			status: "ok",
			detail: "answered for theholocron/holocron with this token",
		});
		expect(JSON.stringify(rows)).not.toContain("api-secret");
	});

	it("notes that a public repository answers without a token", async () => {
		const { rows } = await check({ outcome: "accepted", repoPrivate: false }, api());
		expect(row(rows, "public repository")?.status).toBe("info");
	});

	it("fails a 401 or 403: an API token Codecov refuses is wrong or revoked", async () => {
		const { rows } = await check({ outcome: "refused", status: 401 }, api());
		expect(row(rows, "Codecov API")).toMatchObject({ status: "fail" });
		expect(row(rows, "Codecov API")?.detail).toContain("401");
	});

	it("is info when the repository is not found", async () => {
		const { rows } = await check({ outcome: "not-found", status: 404 }, api());
		expect(row(rows, "repository")).toMatchObject({ status: "info" });
	});

	it("fails for an error that is not about access, including a thrown non-Error", async () => {
		const err = await check(new Error("network down"), api());
		expect(row(err.rows, "Codecov API")).toMatchObject({ status: "fail", detail: "network down" });
		const odd = tokenProbe({
			token: () => "t",
			coverage: () =>
				({
					key: "coverage",
					providerName: "codecov",
					checkToken: () => Promise.reject("odd"),
				}) satisfies Coverage,
			uploadTokenName: UPLOAD,
			apiTokenName: API,
			cliToken: "x",
			repo: "a/b",
		});
		const rows: ProbeRow[] = [];
		await odd.run({
			args: ["--token-name", API],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(row(rows, "Codecov API")).toMatchObject({ status: "fail", detail: "odd" });
	});

	it("fails when no value was handed over for the API token", async () => {
		const { rows } = await check({ outcome: "accepted" }, { args: ["--token-name", API] });
		expect(rows).toEqual([{ status: "fail", label: "token", detail: `no value was given for ${API}` }]);
	});

	it("says there is no repository to ask about, without a request", async () => {
		const { rows, asked } = await check({ outcome: "accepted" }, api({ repo: null }));
		expect(row(rows, "repository")).toMatchObject({ status: "info" });
		expect(row(rows, "Codecov API")).toBeUndefined();
		expect(asked).toEqual([]);
	});
});

describe("parseTokenArgs", () => {
	it("reads the layer and token name in either spelling, and none when not given", () => {
		expect(parseTokenArgs([])).toEqual({});
		expect(parseTokenArgs(["--unknown", "x", "--layer", "ci"])).toEqual({ layer: "ci" });
		expect(parseTokenArgs(["--layer", "ci", "--token-name", "X"])).toEqual({ layer: "ci", tokenName: "X" });
		expect(parseTokenArgs(["--layer=dev", "--token-name=Y"])).toEqual({ layer: "dev", tokenName: "Y" });
	});
});
