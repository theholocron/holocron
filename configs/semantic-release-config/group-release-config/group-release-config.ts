import { defineConfig } from "../define-config/index.js";
import { commentOnlyFor, folderScoped } from "../folder-scoped/index.js";
import type { GroupReleaseOptions } from "./group-release-config.type.js";

type PluginEntry = string | [string, Record<string, unknown> | undefined];

const GROUP = /^[a-z][a-z0-9-]*$/;

/**
 * A semantic-release config that releases one version group of a monorepo,
 * built on the org's `defineConfig()` so its rules, notes layout and plugin
 * order stay the same:
 *
 * - tags are `<group>-v<version>`, so each group finds its own last release;
 * - the commit analyzer and notes generator see only commits that touched the
 *   group's `paths` ({@link folderScoped});
 * - the changelog, the release commit's assets and its message are the group's.
 *
 * Run one `semantic-release` per group. Cross-group dependencies resolve from
 * the registry, so `paths` is the group's folder unless more is listed.
 */
export function groupReleaseConfig(options: GroupReleaseOptions): object {
	const { group, paths = [group], changelogFile = `${group}/CHANGELOG.md`, assets, ...rest } = options;
	if (!GROUP.test(group)) {
		throw new TypeError(
			`release group must be a lowercase folder name like "clients", got ${JSON.stringify(group)}`
		);
	}
	if (paths.length === 0) throw new TypeError(`release group ${JSON.stringify(group)} needs at least one path`);

	const base = defineConfig({
		...rest,
		// `.next` is a build output (`next build` writes a `package.json` there); a release must never commit it. The
		// negations sit in one group with the glob they filter: `@semantic-release/git` skips a negated pattern that
		// stands alone in the list, so as separate entries they excluded nothing (#3267 did that, and a release committed
		// `components/bootstrap/.next/package.json`).
		assets: assets ?? [changelogFile, [`${group}/**/package.json`, "!**/node_modules/**", "!**/.next/**"]],
	}) as { plugins: PluginEntry[] };

	const scope = (entry: PluginEntry): (PluginEntry | [object, unknown])[] => {
		const [name, config] = Array.isArray(entry) ? entry : [entry, undefined];
		switch (name) {
			case "@semantic-release/commit-analyzer":
				return [[folderScoped("analyzeCommits", paths), config]];
			case "@semantic-release/release-notes-generator":
				return [[folderScoped("generateNotes", paths), config]];
			case "@semantic-release/changelog":
				return [[name, { ...config, changelogFile }]];
			case "@semantic-release/git":
				return [[name, { ...config, message: groupMessage(config?.["message"] as string, group) }]];
			case "@semantic-release/github":
				return commentOnlyFor(entry, folderScoped("success", paths));
			default:
				return [entry];
		}
	};

	return { ...base, tagFormat: `${group}-v\${version}`, plugins: base.plugins.flatMap(scope) };
}

/** `chore(release): <version> …` becomes `chore(release): <group> <version> …`. */
function groupMessage(message: string, group: string): string {
	return message.replace(/^chore\(release\): /, `chore(release): ${group} `);
}
