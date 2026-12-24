import { reusableWorkflowRef } from "../../ci-ref/index.js";
import { yamlScalar } from "./yaml-scalar.js";

/** The reusable's inputs a group may set for itself; everything else is shared by all releases. */
const GROUP_INPUTS = ["deploy-on-release", "post-release", "run-build", "sentry-project", "sentry-sourcemaps"] as const;

/**
 * What each boolean input is when a group does not set it: the default the reusable workflow declares. The matrix
 * entry names every per-group boolean explicitly, because `matrix.run-build == true` is false for a group that
 * omits it, and would switch off a build the reusable runs by default.
 */
const BOOLEAN_DEFAULTS: Record<string, boolean> = {
	"deploy-on-release": false,
	"post-release": false,
	"run-build": true,
};

/** Same rule as `groupReleaseConfig()`: the name is a tag prefix and a folder. */
const GROUP_NAME = /^[a-z][a-z0-9-]*$/;

/** Names the `group` choice already uses. */
const RESERVED = ["all", "ungrouped"];

type Inputs = Record<string, string | boolean>;
type Entry = { group: string } & Inputs;
type Parsed = { entry: Entry; tagOnly: boolean };

/** Validate a group's (or the ungrouped release's) own inputs. */
function parseInputs(label: string, inputs: Record<string, unknown>): Inputs {
	for (const [key, value] of Object.entries(inputs)) {
		if (!(GROUP_INPUTS as readonly string[]).includes(key)) {
			throw new TypeError(
				`release: ${label} sets "${key}", which is not per-release; use one of ${GROUP_INPUTS.join(", ")}`
			);
		}
		if (typeof value !== "string" && typeof value !== "boolean") {
			throw new TypeError(`release: ${label} input "${key}" must be a string or a boolean`);
		}
	}
	return inputs as Inputs;
}

/**
 * Validate a `release` `groups` list and flatten it to matrix entries.
 * A group is its folder name, or `{ name, ...inputs }` to set some of the reusable's
 * inputs for that group alone (`sentry-project` and `deploy-on-release` belong to one
 * release, not to every release in the matrix).
 */
function parseGroups(groups: unknown): Parsed[] {
	if (!Array.isArray(groups) || groups.length === 0) {
		throw new TypeError("release: `groups` must be a non-empty list of version-group folders");
	}
	const seen = new Set<string>();
	return groups.map((raw: unknown): Parsed => {
		const {
			name,
			"tag-only": tagOnly,
			...inputs
		} = typeof raw === "string"
			? { name: raw }
			: ((raw ?? {}) as Record<string, unknown> & { name?: unknown; "tag-only"?: unknown });
		if (tagOnly !== undefined && typeof tagOnly !== "boolean") {
			throw new TypeError(`release: group "${String(name)}" input "tag-only" must be a boolean`);
		}
		if (typeof name !== "string" || !GROUP_NAME.test(name) || RESERVED.includes(name)) {
			throw new TypeError(
				`release: a group is a lowercase folder name like "clients" (not ${RESERVED.map((r) => `"${r}"`).join(" or ")}), got ${JSON.stringify(name)}`
			);
		}
		if (seen.has(name)) throw new TypeError(`release: group "${name}" is listed twice`);
		seen.add(name);
		return { entry: { group: name, ...parseInputs(`group "${name}"`, inputs) }, tagOnly: tagOnly === true };
	});
}

/**
 * The `release` thin caller for a repo that releases several version groups:
 * a `plan` job picks the groups, and a matrix job calls the reusable workflow once per
 * group. `base` is the plain caller template; its triggers, permissions and concurrency
 * are kept, and its `jobs:` replaced.
 *
 * - Groups release **one at a time** (`max-parallel: 1`): each release pushes a commit to
 *   the branch, and the next group's run checks out the branch tip (see the reusable's
 *   `group` input). `fail-fast` is off so one group's failure does not skip the rest.
 * - A push releases every group; a manual run can pick one (and dry-run it) with the
 *   `group` input. A job's `if:` cannot see `matrix`, so the choice is made in `plan`.
 * - `ungrouped` also releases everything that is in **no** group, together and under the
 *   repo's plain tags, as the single release did before; it runs **last**, from the branch's
 *   current tip (`from-branch-tip`), once every group has released. Packages in no group
 *   depend on the groups' packages through `workspace:` ranges, which are rewritten to
 *   concrete versions at publish time, so the groups must be on npm first; list `groups` in
 *   dependency order (a group before the groups that depend on it). It is skipped if a group
 *   failed, so a failed dependency does not leave a package published against a version
 *   that is not on npm. It takes the same per-release inputs as a group (`true` for none).
 *   A repo with groups and packages in no group needs it, or those packages would stop
 *   releasing.
 * - A group with `"tag-only": true` publishes nothing to npm (a tag and a moving major tag only). The repo-wide
 *   release must not wait on it, so it is not in the `release-groups` matrix: the plan job has a second list
 *   (`tag-only-groups`) and a `release-tag-only` job runs it **after** the repo-wide release (never beside it, since
 *   each release pushes a commit), with `release` leaving it out of its `needs`. Its failure still fails the run, but
 *   cannot stop the CLI's release. A group that publishes to npm is unchanged: its failure still skips the release.
 * - With `republish`, a manual run can also give `republish_tag` (and the group of that tag): the reusable then
 *   skips semantic-release and publishes what npm lacks for the tag. `all` is refused in `plan`, because one tag
 *   belongs to one release; the ungrouped release is told the groups it leaves out (`exclude-groups`).
 * - `shared` entries (and the template's own `dry-run`) go to every release; the
 *   per-group inputs come from the matrix entry.
 */
export function groupedPublishCaller(
	base: string,
	groups: unknown,
	shared: Record<string, unknown>,
	ungrouped: unknown = false,
	/** Add the manual republish path (`republish_tag`): needs the reusable that has the `republish-tag` input. */
	republish = false
): string {
	const parsed = parseGroups(groups);
	const entries = parsed.map((group) => group.entry);
	const npmEntries = parsed.filter((group) => !group.tagOnly).map((group) => group.entry);
	const tagOnlyEntries = parsed.filter((group) => group.tagOnly).map((group) => group.entry);
	if (npmEntries.length === 0) {
		throw new TypeError("release: every group is `tag-only`; at least one group must publish to npm");
	}
	const ungroupedInputs =
		ungrouped === true
			? {}
			: ungrouped && typeof ungrouped === "object" && !Array.isArray(ungrouped)
				? parseInputs("`ungrouped`", ungrouped as Record<string, unknown>)
				: undefined;
	if (ungrouped !== false && ungrouped !== undefined && ungroupedInputs === undefined) {
		throw new TypeError("release: `ungrouped` must be true, or an object of per-release inputs");
	}

	const perGroup = GROUP_INPUTS.filter((key) => entries.some((entry) => key in entry));
	const clash = [...perGroup, ...Object.keys(ungroupedInputs ?? {})].filter((key) => key in shared);
	if (clash.length > 0) {
		throw new TypeError(`release: ${[...new Set(clash)].join(", ")} is set both for every release and for one`);
	}

	const groupInput = [
		"      group:",
		"        description: >",
		"          Release one version group instead of all of them. Push-triggered",
		"          runs always release everything.",
		"        required: false",
		"        default: all",
		"        type: choice",
		"        options:",
		"          - all",
		...(ungroupedInputs ? ["          - ungrouped"] : []),
		...entries.map((entry) => `          - ${entry.group}`),
		...(republish
			? [
					"      republish_tag:",
					"        description: >",
					"          Publish what npm lacks for an existing release instead of releasing (holocron#1387):",
					"          the tag, `<group>-v<version>` or `v<version>`, with `group` set to its group (or",
					"          `ungrouped` for `v<version>`). The tag must be on main or alpha. No tag, release or",
					"          commit is made. Leave empty for a normal release; `dry_run` previews it.",
					"        required: false",
					'        default: ""',
					"        type: string",
				]
			: []),
		"",
	].join("\n");

	const head = base
		.slice(0, base.indexOf("jobs:\n"))
		// the first `type: boolean` is the template's `dry_run` input
		.replace(/( {8}type: boolean\n)/, `$1${groupInput}`);

	// the plain caller template always has a `with:` block; if it ever stops, this fails rather than guesses
	const templateWith = base
		.match(/ {4}with:\n((?: {6}[^\n]+\n)*)/)![1]!
		.split("\n")
		.filter(Boolean);
	const sharedWith = Object.entries(shared).map(([key, value]) => `      ${key}: ${yamlScalar(value)}`);

	// Only a manual run can republish: on a push `inputs` is empty and the tag stays blank.
	const republishWith = republish
		? ["      republish-tag: ${{ github.event_name == 'workflow_dispatch' && inputs.republish_tag || '' }}"]
		: [];

	const matrixWith = [
		...templateWith,
		...republishWith,
		"      group: ${{ matrix.group }}",
		...sharedWith,
		...perGroup.map((key) => {
			const boolean = entries.every((entry) => !(key in entry) || typeof entry[key] === "boolean");
			return `      ${key}: \${{ matrix.${key}${boolean ? " == true" : ""} }}`;
		}),
	];

	const withDefaults = (list: Entry[]) =>
		list.map((entry) => ({
			...entry,
			...Object.fromEntries(
				perGroup
					.filter((key) => key in BOOLEAN_DEFAULTS && !(key in entry))
					.map((key) => [key, BOOLEAN_DEFAULTS[key]])
			),
		}));
	const matrixJson = (list: Entry[]) => JSON.stringify(withDefaults(list)).replaceAll("'", "''");
	const uses = `    uses: ${reusableWorkflowRef("release.yml")}`;

	const ungroupedJob = ungroupedInputs
		? [
				"  release:",
				"    name: release",
				"    # last: the packages in no group depend on the groups' packages, which must be on npm first.",
				"    # Runs even if the groups were skipped (a manual run picked `ungrouped`), but not if one failed.",
				"    needs: [plan, release-groups]",
				"    if: >-",
				"      ${{ !cancelled() && needs.plan.result == 'success' && needs.release-groups.result != 'failure' &&",
				"      (inputs.group == '' || inputs.group == 'all' || inputs.group == 'ungrouped') }}",
				uses,
				"    with:",
				...templateWith,
				...republishWith,
				...(republish ? [`      exclude-groups: ${entries.map((entry) => entry.group).join(" ")}`] : []),
				"      from-branch-tip: true",
				...sharedWith,
				...Object.entries(ungroupedInputs).map(([key, value]) => `      ${key}: ${yamlScalar(value)}`),
				"    secrets: inherit",
			]
		: [];

	// Tag-only groups publish nothing to npm, so the repo-wide release does not wait on them (a failing one must not
	// block the CLI) and they run after it: each release pushes a commit, so two releases never run side by side.
	const tagOnlyJob =
		tagOnlyEntries.length > 0
			? [
					"",
					"  release-tag-only:",
					"    name: release ${{ matrix.group }}",
					"    # Last, and in no job's `needs`: a tag-only group publishes nothing to npm, so its failure fails the run",
					"    # (it stays visible) but cannot hold back the repo-wide release. Runs after a failed or skipped release.",
					`    needs: [${ungroupedInputs ? "plan, release-groups, release" : "plan, release"}]`,
					"    if: >-",
					"      ${{ !cancelled() && needs.plan.result == 'success' &&",
					"      needs.plan.outputs.tag-only-groups != '[]' }}",
					"    strategy:",
					"      fail-fast: false",
					"      max-parallel: 1",
					"      matrix:",
					"        include: ${{ fromJSON(needs.plan.outputs.tag-only-groups) }}",
					uses,
					"    with:",
					...matrixWith,
					"    secrets: inherit",
				]
			: [];
	const hasTagOnly = tagOnlyEntries.length > 0;

	return [
		`${head}jobs:`,
		"  plan:",
		"    name: Plan",
		"    runs-on: ubuntu-latest",
		"    permissions: {}",
		"    outputs:",
		"      groups: ${{ steps.plan.outputs.groups }}",
		...(hasTagOnly ? ["      tag-only-groups: ${{ steps.plan.outputs.tag-only-groups }}"] : []),
		"    steps:",
		"      - id: plan",
		"        name: Choose the groups to release",
		"        env:",
		"          GROUP: ${{ inputs.group }}",
		...(republish ? ["          REPUBLISH_TAG: ${{ inputs.republish_tag }}"] : []),
		`          ALL_GROUPS: '${matrixJson(npmEntries)}'`,
		...(hasTagOnly ? [`          ALL_TAG_ONLY_GROUPS: '${matrixJson(tagOnlyEntries)}'`] : []),
		"        run: |",
		...(republish
			? [
					'          if [ -n "$REPUBLISH_TAG" ] && { [ -z "$GROUP" ] || [ "$GROUP" = "all" ]; }; then',
					'            echo "::error::republish_tag needs one group (or ungrouped), not all"; exit 1',
					"          fi",
				]
			: []),
		'          if [ -n "$GROUP" ] && [ "$GROUP" != "all" ]; then',
		`            groups=$(jq -c --arg group "$GROUP" '[.[] | select(.group == $group)]' <<<"$ALL_GROUPS")`,
		...(hasTagOnly
			? [
					`            tag_only=$(jq -c --arg group "$GROUP" '[.[] | select(.group == $group)]' <<<"$ALL_TAG_ONLY_GROUPS")`,
				]
			: []),
		"          else",
		"            groups=$ALL_GROUPS",
		...(hasTagOnly ? ["            tag_only=$ALL_TAG_ONLY_GROUPS"] : []),
		"          fi",
		'          echo "groups=$groups" >> "$GITHUB_OUTPUT"',
		...(hasTagOnly ? ['          echo "tag-only-groups=$tag_only" >> "$GITHUB_OUTPUT"'] : []),
		"",
		`  ${ungroupedInputs ? "release-groups" : "release"}:`,
		"    name: release ${{ matrix.group }}",
		...(ungroupedInputs || hasTagOnly
			? [
					"    # Choosing `ungrouped` (or a tag-only group) by hand leaves the plan empty, and a matrix with no entries fails the run.",
					"    needs: plan",
					"    if: ${{ needs.plan.outputs.groups != '[]' }}",
				]
			: ["    needs: plan"]),
		"    strategy:",
		"      fail-fast: false",
		"      max-parallel: 1",
		"      matrix:",
		"        include: ${{ fromJSON(needs.plan.outputs.groups) }}",
		uses,
		"    with:",
		...matrixWith,
		"    secrets: inherit",
		...(ungroupedJob.length > 0 ? ["", ...ungroupedJob] : []),
		...tagOnlyJob,
		"",
	].join("\n");
}
