import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadConfig } from "../config-system.js";

/** Secrets removed on purpose after the move (#1864 follow-up): nothing reads them any more (super-linter, Storybook sandbox). */
const DEAD_SECRETS = [
	"STORYBOOK_CODE_SANDBOX_API_TOKEN",
	"SUPER_LINTER_APP_ID",
	"SUPER_LINTER_GPG_PASSPHRASE",
	"SUPER_LINTER_GPG_PRIVATE_KEY",
	"SUPER_LINTER_PRIVATE_KEY",
	// The Sentry DSN is a public ingest key: the synced variable `HOLOCRON_SENTRY_DSN` replaced both secrets.
	"NEXT_PUBLIC_SENTRY_DSN",
	"SENTRY_DSN",
	// The Lighthouse token is no longer synced to an org secret; a repo that runs Lighthouse holds it at repo scope.
	"LHCI_GITHUB_APP_TOKEN",
];

/** The organization secrets only holocron's own reusable workflows read (#2062); the rest are read by `.github` too. */
const ONLY_HOLOCRON = [
	"HOLOCRON_CLOUDFLARE_TOKEN",
	"HOLOCRON_CODECOV_UPLOAD_TOKEN",
	"HOLOCRON_SENTRY_RELEASE_TOKEN",
	"HOLOCRON_TURBO_TOKEN",
	"SENTINEL_GITHUB_APP_PRIVATE_KEY",
];

/** The remote the layers are derived from (#2069); `moved` is a scratch directory with none. */
const gitExec = async () => "https://github.com/theholocron/holocron.git";

/** The `repo` keys exactly as `holocron.config.ts` had them inline before #1787 (a verbatim copy of the old text). */
const INLINE_REPO = new URL("./repo-block.inline.fixture.txt", import.meta.url);
/** The file those keys moved to: this repo's own `.holocron/repo.ts`. */
const MOVED_REPO = fileURLToPath(new URL("../../../../../.holocron/repo.ts", import.meta.url));

/** What stays in the config: `defaultBranch` (and, here standing in for the preset, `protection`). */
const STAYS = `defaultBranch: "main", protection: "strict"`;
const base = (inlineRepo: string) =>
	`export default {
	name: "demo",
	providers: { source: "github" },
	repo: { ${STAYS},
${inlineRepo}
	},
};
`;

describe("the repo block moved to .holocron/repo.ts (#1787)", () => {
	let inline: string;
	let moved: string;

	beforeEach(async () => {
		inline = await mkdtemp(join(tmpdir(), "holocron-repo-inline-"));
		moved = await mkdtemp(join(tmpdir(), "holocron-repo-moved-"));
	});
	afterEach(async () => {
		await rm(inline, { recursive: true, force: true });
		await rm(moved, { recursive: true, force: true });
	});

	it("resolves to the same repo settings as the old inline text", async () => {
		// And (#2062): the old text predates reader lists, which an organization secret entry needs to load at all.
		const oldText = (await readFile(INLINE_REPO, "utf8")).replace(
			/(secrets: \{[\s\S]*?scope: "org=theholocron",)/,
			'$1 repos: ["theholocron/holocron"],'
		);
		await writeFile(join(inline, "holocron.config.ts"), base(oldText));
		await writeFile(join(moved, "holocron.config.ts"), base(""));
		await mkdir(join(moved, ".holocron"));
		await copyFile(MOVED_REPO, join(moved, ".holocron", "repo.ts"));

		const before = (await loadConfig(inline)).resolved.repo;
		const after = (await loadConfig(moved, { gitExec })).resolved.repo;

		// `variables` is the one deliberate difference since the move (#1817): the old inline text had literal values,
		// the file now names the keys of a 1Password Environment. Everything else must match.
		expect(after?.variables?.sync).toEqual([
			{
				environment: "theholocron/holocron - ci",
				scope: "org=theholocron",
				keys: [
					"HOLOCRON_AXIOM_DATASET",
					"HOLOCRON_CLOUDFLARE_ACCOUNT_ID",
					"HOLOCRON_CLOUDFLARE_PAGES_PROJECT",
					"HOLOCRON_POSTHOG_PROJECT_TOKEN",
					"HOLOCRON_SENTRY_DSN",
					"HOLOCRON_SENTRY_ORG",
					"HOLOCRON_TURBO_TEAM",
					"HOLOCRON_VERCEL_TEAM_ID",
					"SENTINEL_GITHUB_APP_ID",
				],
			},
		]);
		expect(after?.variables).not.toHaveProperty("org");
		// And (#2430): the area labels are new, so the old inline text has none.
		expect(Object.keys(after?.labels?.areas ?? {})).toContain("cli");
		// And (#2636): the required checks are written down in the file, not derived, so the old inline text has none.
		expect(after?.requiredChecks).toHaveLength(20);
		// And (#2674): the `sentinel-production` Environment, with its reviewer, and `sentinel-preview` are new, so the old
		// inline text has none.
		expect(after?.environments?.map((entry) => entry.name)).toEqual([
			"sentinel-production",
			"sentinel-preview",
			"ci-circleci",
		]);
		// And (#2733): the saved views of the Issues page are new, so the old inline text has none.
		expect(Object.keys(after?.views ?? {})).toContain("blocked");
		// And (#2894): `alpha` is protected beside the default branch; the old text had no such list.
		expect(after?.protectedBranches).toEqual(["alpha"]);
		const {
			protectedBranches: _protectedBranches,
			variables: _movedVariables,
			labels: _labels,
			views: _views,
			requiredChecks: _requiredChecks,
			environments: _environments,
			...afterRest
		} = after!;
		const { variables: _inlineVariables, ...beforeRest } = before!;
		// And (#1864): eight synced secrets are named `HOLOCRON_<NAME>` now; the same tokens, renamed.
		const renamed: Record<string, string> = {
			AXIOM_TOKEN: "HOLOCRON_AXIOM_TOKEN",
			CLOUDFLARE_API_TOKEN: "HOLOCRON_CLOUDFLARE_TOKEN",
			CODECOV_TOKEN: "HOLOCRON_CODECOV_UPLOAD_TOKEN",
			FERN_TOKEN: "HOLOCRON_FERN_TOKEN",
			VERCEL_PROTECTION_BYPASS_SECRET: "HOLOCRON_VERCEL_PROTECTION_BYPASS_SECRET",
			VERCEL_TOKEN: "HOLOCRON_VERCEL_TOKEN",
			SENTRY_AUTH_TOKEN: "HOLOCRON_SENTRY_RELEASE_TOKEN",
			TURBO_TOKEN: "HOLOCRON_TURBO_TOKEN",
		};
		for (const entry of beforeRest.secrets?.sync ?? []) {
			// And (#2069): the entries name the `ci` layer, so the Environment is `<org/repo> - ci`.
			entry.environment = "theholocron/holocron - ci";
			entry.keys = entry.keys
				?.filter((key) => !DEAD_SECRETS.includes(key) && key !== "SENTINEL_GITHUB_APP_ID") // a variable now
				.map((key) => renamed[key] ?? key)
				.sort();
		}
		// And (#2062): the organization entry is two, each with its readers. The first is read by `holocron` and the
		// frozen reusables in `.github`; the second only by holocron's own workflows.
		const sync = beforeRest.secrets!.sync!;
		const org = sync.find((entry) => entry.scope === "org=theholocron")!;
		const readByBoth = org.keys!.filter((key) => !ONLY_HOLOCRON.includes(key));
		sync.splice(
			sync.indexOf(org),
			1,
			{ ...org, keys: readByBoth, repos: ["theholocron/holocron", "theholocron/.github"] },
			{
				...org,
				// And (#2934): the `templates` release reads the token that writes the template repos.
				keys: [...org.keys!.filter((key) => ONLY_HOLOCRON.includes(key)), "HOLOCRON_TEMPLATES_TOKEN"].sort(),
				repos: ["theholocron/holocron"],
			}
		);
		// And (#3093): the two secrets a repository made from a template reads are entries of their own with `keepReaders`,
		// so `sync secrets` keeps the repositories `setup` added and `doctor secrets` expects them.
		const [both, only] = sync.filter((entry) => entry.scope === "org=theholocron");
		both!.keys = both!.keys!.filter((key) => key !== "HOLOCRON_FERN_TOKEN");
		only!.keys = only!.keys!.filter((key) => key !== "HOLOCRON_CLOUDFLARE_TOKEN");
		sync.splice(
			sync.indexOf(both!) + 1,
			0,
			{ ...both!, keys: ["HOLOCRON_FERN_TOKEN"], keepReaders: true },
			{ ...only!, keys: ["HOLOCRON_CLOUDFLARE_TOKEN"], keepReaders: true }
		);
		// And (#2210): the daily `check-tokens` workflow reads `HOLOCRON_USER_SYNC_TOKEN`, so the repository-scoped entry syncs it.
		const repoEntry = sync.find((entry) => entry.scope === undefined)!;
		repoEntry.keys = [...repoEntry.keys!, "HOLOCRON_USER_SYNC_TOKEN"].sort();
		// And (#2366): the `sync-incidents` workflow reads the Checkly key that lists the status page's incidents.
		repoEntry.keys = [...repoEntry.keys, "HOLOCRON_CHECKLY_TOKEN"].sort();
		// And (#2359): the ping URLs of the scheduled workflows' heartbeats, one repository secret each, before the last entry.
		sync.splice(sync.length - 1, 0, {
			environment: "theholocron/holocron - ci",
			scope: "repo",
			keys: [
				"HOLOCRON_HEARTBEAT_CHECK_TOKENS",
				"HOLOCRON_HEARTBEAT_DOCTOR_TOKENS",
				"HOLOCRON_HEARTBEAT_RECONCILE_PROJECTS",
				"HOLOCRON_HEARTBEAT_SYNC_INCIDENTS",
				"HOLOCRON_HEARTBEAT_SYNC_PRS",
				"HOLOCRON_HEARTBEAT_SYNC_SPECS",
			],
		});
		// And (#3214): the UI folders' Chromatic project tokens and the Cypress Cloud key, repository secrets, before the last entry.
		sync.splice(sync.length - 1, 0, {
			environment: "theholocron/holocron - ci",
			scope: "repo",
			keys: [
				"HOLOCRON_CHROMATIC_PROJECT_TOKEN_BOOTSTRAP",
				"HOLOCRON_CHROMATIC_PROJECT_TOKEN_DISPLAY",
				"HOLOCRON_CHROMATIC_PROJECT_TOKEN_FORMS",
				"HOLOCRON_CHROMATIC_PROJECT_TOKEN_INTERACTION",
				"HOLOCRON_CHROMATIC_PROJECT_TOKEN_PAGE",
				"HOLOCRON_CYPRESS_RECORD_KEY",
			],
		});
		// And (#2745): the two Sentinel Environments' Vercel tokens are synced from the `prod` and `preview` layers, last.
		sync.push(
			{
				environment: "theholocron/holocron - prod",
				scope: "env=sentinel-production",
				keys: ["HOLOCRON_VERCEL_TOKEN"],
			},
			{
				environment: "theholocron/holocron - preview",
				scope: "env=sentinel-preview",
				keys: ["HOLOCRON_VERCEL_TOKEN"],
			}
		);
		// And (#3176): the CircleCI token and project slug of the `ci-circleci` Environment, from the `ci` layer, after those.
		sync.push({
			environment: "theholocron/holocron - ci",
			scope: "env=ci-circleci",
			keys: ["HOLOCRON_CIRCLECI_TOKEN", "HOLOCRON_CIRCLECI_PROJECT"],
		});
		// And (#3160): the CircleCI project variable of the generated config's status step.
		sync.push({
			environment: "theholocron/holocron - ci",
			scope: "circleci",
			keys: ["HOLOCRON_STATUS_TOKEN"],
		});
		// And (components#147): `components` reads the release token, so it is an entry of its own after the first.
		const first = sync.find((entry) => entry.keys?.includes("HOLOCRON_RELEASE_TOKEN"))!;
		first.keys = first.keys!.filter((key) => key !== "HOLOCRON_RELEASE_TOKEN");
		sync.splice(sync.indexOf(first) + 1, 0, {
			...first,
			repos: [...first.repos!, "theholocron/components"],
			keys: ["HOLOCRON_RELEASE_TOKEN"],
		});
		// And (#3185): the day a token with no reported expiry stops working.
		beforeRest.secrets!.expires = { HOLOCRON_CIRCLECI_TOKEN: "2027-12-09", HOLOCRON_STATUS_TOKEN: "2027-12-10" };
		expect(afterRest).toEqual(beforeRest);
		// Guard against a vacuous pass: the moved keys are really there on both sides, and the kept ones too.
		expect(before).toMatchObject({
			defaultBranch: "main",
			protection: "strict",
			teams: [{ slug: "gatekeepers", permission: "maintain" }],
			topics: expect.arrayContaining(["holocron"]),
			variables: { org: { TURBO_TEAM: "iamnewton" } }, // the old inline text
			secrets: {
				sync: expect.arrayContaining([expect.objectContaining({ environment: "theholocron/holocron - ci" })]),
			},
		});
	});

	it("refuses a key set both in the config and in the file", async () => {
		await writeFile(join(moved, "holocron.config.ts"), base(`topics: ["x"],`));
		await mkdir(join(moved, ".holocron"));
		await copyFile(MOVED_REPO, join(moved, ".holocron", "repo.ts"));

		await expect(loadConfig(moved)).rejects.toThrow(/repo\.topics is set in the config and in/);
	});

	it("keeps no secret value in the file: every secret entry is a name", async () => {
		const text = await readFile(MOVED_REPO, "utf8");
		const keys = [...text.matchAll(/^\s+"([A-Z][A-Z0-9_]+)",$/gm)].map((m) => m[1]);
		expect(keys.length).toBeGreaterThan(20);
		for (const key of keys) expect(key).toMatch(/^[A-Z][A-Z0-9_]*$/);
	});
});
