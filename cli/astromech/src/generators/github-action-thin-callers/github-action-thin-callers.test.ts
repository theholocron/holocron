import { describe, expect, it, vi } from "vitest";

import { REUSABLE_WORKFLOWS } from "../github-action-reusable-workflows/index.js";
import {
	deriveDeployPaths,
	extractPreviewConfig,
	generateCombinedDeployContent,
	generateThinCallerContent,
	KNOWN_WORKFLOWS,
	normalizeWorkflowWith,
	withCacheMode,
	WORKFLOW_CHECK_CONTEXTS,
	WORKFLOW_TEMPLATES,
} from "./github-action-thin-callers.js";

describe("the callers that spend a vendor's quota on a pull request (#3214, #3332)", () => {
	it("test:visual runs again when a draft pull request is marked ready, because its reusable skips a draft", () => {
		expect(WORKFLOW_TEMPLATES["test:visual"]).toMatch(
			/\n {2}pull_request:\n {4}types: \[opened, synchronize, reopened, ready_for_review\]\n/
		);
	});

	it("test:unit does not: its reusable tests a draft in full, so a second run repeats every row", () => {
		expect(WORKFLOW_TEMPLATES["test:unit"]).toMatch(/\n {2}pull_request:\n(?! {4}types)/);
		expect(generateThinCallerContent("test:unit", { "run-storybook": true })).not.toContain("ready_for_review");
	});

	it("test:unit runs on ready_for_review only when the user-flow leg records to Cypress Cloud", () => {
		expect(generateThinCallerContent("test:unit", { "run-user-flow": true })).toMatch(
			/\n {2}pull_request:\n {4}types: \[opened, synchronize, reopened, ready_for_review\]\n/
		);
	});

	it("keeps the default pull request triggers elsewhere", () => {
		expect(WORKFLOW_TEMPLATES["typecheck"]).toMatch(/\n {2}pull_request:\n(?! {4}types)/);
	});
});

describe("the deploy-preview caller", () => {
	const yaml = WORKFLOW_TEMPLATES["deploy-preview"]!;

	it("also runs when the PR closes, for the reusable's cleanup job (holocron#1021)", () => {
		expect(yaml).toContain("types: [opened, synchronize, reopened, labeled, closed]");
	});

	it("queues a run behind one in flight instead of cancelling it, so a close waits for a deploy to finish", () => {
		expect(yaml).toContain("cancel-in-progress: false");
	});

	it("grants the reusable's jobs what they ask for, cleanup included (deployments: write)", () => {
		expect(yaml).toContain("deployments: write");
	});
});

describe("the deploy-sentinel caller", () => {
	const yaml = WORKFLOW_TEMPLATES["deploy-sentinel"]!;

	it("titles a manual run as manual and a push run with the title alone, and keeps the id as its name", () => {
		expect(yaml).toContain("name: deploy-sentinel\n");
		expect(yaml).toContain(
			`run-name: "\${{ github.event_name == 'workflow_dispatch' && 'Deploy Sentinel (manual)' || 'Deploy Sentinel' }}"\n`
		);
	});
});

describe("the deploy-app callers (#3355)", () => {
	const production = WORKFLOW_TEMPLATES["deploy-app"]!;
	const main = WORKFLOW_TEMPLATES["deploy-main"]!;

	it("production runs by hand with a required ref, and after a release run on main", () => {
		expect(production).toMatch(/workflow_dispatch:\n {4}inputs:\n {6}ref:\n[\s\S]*?required: true\n/);
		expect(production).toMatch(
			/workflow_run:\n {4}workflows: \[release\]\n {4}types: \[completed\]\n {4}branches: \[main\]\n/
		);
	});

	it("production judges the release in the reusable, and deploys one that failed or was a dry run never", () => {
		expect(production).toContain(
			"github.event.workflow_run.conclusion == 'success' && github.event.workflow_run.event == 'push'"
		);
		expect(production).toContain("release-sha: ${{ github.event.workflow_run.head_sha }}");
		expect(production).toContain("ref: ${{ inputs.ref }}");
		expect(production).toContain("uses: theholocron/holocron/.github/workflows/deploy-app.yml@ci-v1");
	});

	it("production takes the apps and the Environment from the manifest's with, and keeps its own inputs", () => {
		const out = generateThinCallerContent("deploy-app", { apps: "api web admin", environment: "production" });
		expect(out).toContain("      apps: api web admin\n");
		expect(out).toContain("      environment: production\n");
		expect(out).toContain("      release-sha: ${{ github.event.workflow_run.head_sha }}\n");
		expect(out).toContain("      ref: ${{ inputs.ref }}\n");
		expect(out).toContain("cache-mode: read");
	});

	it("the main preview runs on every push to main with no approval of its own, in its own Environment and target", () => {
		expect(main).toMatch(/\n {2}push:\n {4}branches: \[main\]\n/);
		expect(main).not.toContain("workflow_run");
		const out = generateThinCallerContent("deploy-main", { apps: "api web admin" });
		expect(out).toContain("      environment: preview\n");
		expect(out).toContain("      target: preview\n");
		expect(out).toContain("      apps: api web admin\n");
		expect(out).not.toContain("cache-mode");
	});

	it("a consumer may point the main preview at another Environment", () => {
		const out = generateThinCallerContent("deploy-main", { apps: "api", environment: "staging" });
		expect(out).toContain("      environment: staging\n");
		expect(out).not.toContain("environment: preview");
	});

	it("both are named for their ids and title their runs", () => {
		expect(production).toContain("name: deploy-app\n\nrun-name: ");
		expect(main).toContain(
			"run-name: \"${{ github.event_name == 'workflow_dispatch' && 'Deploy Main (manual)' || 'Deploy Main' }}\""
		);
	});
});

describe("every thin caller", () => {
	it("has exactly one run-name, after its name", () => {
		const bad = Object.entries(WORKFLOW_TEMPLATES)
			.filter(
				([, text]) =>
					(text.match(/^run-name:/gm) ?? []).length !== 1 || !/^name: [^\n]*\n\nrun-name: /m.test(text)
			)
			.map(([id]) => id);
		expect(bad).toEqual([]);
	});
});

describe("WORKFLOW_TEMPLATES", () => {
	it("KNOWN_WORKFLOWS mirrors the template keys", () => {
		expect([...KNOWN_WORKFLOWS].sort()).toEqual(Object.keys(WORKFLOW_TEMPLATES).sort());
	});

	it("every template is a non-empty YAML string with a name: header", () => {
		for (const yaml of Object.values(WORKFLOW_TEMPLATES)) {
			expect(yaml).toMatch(/^name: /);
			expect(yaml.length).toBeGreaterThan(20);
		}
	});

	it("check contexts point at real workflow names, in '{workflow} / {job}' form", () => {
		for (const [name, context] of Object.entries(WORKFLOW_CHECK_CONTEXTS)) {
			expect(KNOWN_WORKFLOWS.has(name)).toBe(true);
			expect(context).toMatch(/ \/ /);
		}
	});

	it("uses the Conclusion aggregate only for genuinely multi-job tasks", () => {
		// test:unit (5 conditional jobs) needs a fan-in; every other task is a
		// single always-run job, so its own conclusion already is the check.
		expect(WORKFLOW_CHECK_CONTEXTS["test:unit"]).toBe("test:unit / Conclusion");
		expect(WORKFLOW_CHECK_CONTEXTS["validate:specs"]).toBe("validate:specs / Validate ADRs and specs");
		expect(WORKFLOW_CHECK_CONTEXTS["validate:docs"]).toBe("validate:docs / Validate docs");
		expect(WORKFLOW_CHECK_CONTEXTS["validate"]).toBeUndefined();
		expect(WORKFLOW_CHECK_CONTEXTS["lint:code"]).toBe("lint:code / Run eslint, actionlint and prettier");
		expect(WORKFLOW_CHECK_CONTEXTS["measure:bundle"]).toBe("measure:bundle / Upload bundle stats to Codecov");
	});
});

describe("generateThinCallerContent", () => {
	it("returns empty string for unknown workflow name", () => {
		expect(generateThinCallerContent("nonexistent-workflow")).toBe("");
	});

	it("returns base template unchanged when withOverrides is empty / omitted", () => {
		const base = generateThinCallerContent("test:unit", {});
		expect(base).toContain("name: test:unit");
		expect(base).toContain("secrets: inherit");
		expect(generateThinCallerContent("test:unit")).toBe(base);
	});

	it("injects boolean and string overrides into an existing with: block", () => {
		const content = generateThinCallerContent("test:unit", {
			enable: true,
			debug: false,
			version: "1.2.3",
		});
		expect(content).toContain("with:");
		expect(content).toContain("enable: true");
		expect(content).toContain("debug: false");
		expect(content).toContain("version: 1.2.3");
		expect(content).toContain("secrets: inherit");
	});

	it("passes a CodeQL config file through to the scan:code reusable (holocron#3147)", () => {
		const content = generateThinCallerContent("scan:code", { "config-file": ".github/codeql/codeql-config.yml" });
		expect(content).toContain("uses: theholocron/holocron/.github/workflows/scan-code.yml@ci-v1");
		expect(content).toContain("with:");
		expect(content).toContain("config-file: .github/codeql/codeql-config.yml");
		expect(content).toContain("secrets: inherit");
		// A repo that sets none keeps the caller it had.
		expect(generateThinCallerContent("scan:code", {})).not.toContain("config-file");
	});

	it("passes a query suite, a language list and autobuild: false to the scan:code reusable (holocron#3314)", () => {
		const content = generateThinCallerContent(
			"scan:code",
			normalizeWorkflowWith({
				queries: "security-and-quality",
				languages: ["javascript-typescript", "actions"],
				autobuild: false,
			})
		);
		expect(content).toContain("queries: security-and-quality");
		expect(content).toContain(`languages: '["javascript-typescript","actions"]'`);
		expect(content).toContain("autobuild: false");
		// Without them the caller carries none of the new inputs.
		const plain = generateThinCallerContent("scan:code", {});
		for (const key of ["queries", "languages", "autobuild"]) expect(plain).not.toContain(key);
	});

	it("single-quotes a JSON string so it stays one string, doubling any apostrophe", () => {
		const uploads = JSON.stringify([
			{ flag: "apps", files: "apps/*/coverage/lcov.info" },
			{ flag: "skills", files: "skills/o'brien/lcov.info" },
		]);
		const content = generateThinCallerContent("test:unit", { uploads });
		const line = content.split("\n").find((l) => l.startsWith("      uploads: "))!;
		const quoted = line.slice("      uploads: ".length);
		expect(quoted.startsWith("'") && quoted.endsWith("'")).toBe(true);
		// undo YAML's single-quote escaping, as the workflow parser does
		expect(quoted.slice(1, -1).replaceAll("''", "'")).toBe(uploads);
	});

	it("injects overrides before secrets: inherit when the template has no with: block", () => {
		const content = generateThinCallerContent("lint:code", { "yaml-config": "custom.yml" });
		expect(content).toContain("yaml-config: custom.yml");
	});

	it("replaces an existing key when the override matches it", () => {
		const content = generateThinCallerContent("lint:code", { "yaml-config": "custom.yml" });
		expect(content.match(/yaml-config:/g)).toHaveLength(1);
		expect(content).toContain("yaml-config: custom.yml");
	});

	it("single-quotes an override value that looks like a YAML mapping node", () => {
		const content = generateThinCallerContent("lint:code", { config: '{"key":"val"}' });
		expect(content).toContain(`config: '{"key":"val"}'`);
	});

	it("renders a # comment line above a with: entry when given", () => {
		const content = generateThinCallerContent(
			"lint:code",
			{ "super-linter-env": '{"VALIDATE_YAML":"true"}' },
			undefined,
			undefined,
			{ "super-linter-env": "linters: yamllint" }
		);
		expect(content).toContain("      # linters: yamllint\n      super-linter-env:");
	});

	it("skips a malformed line when merging into an existing with: block", () => {
		const sentinel = "__test_with_malformed__";
		WORKFLOW_TEMPLATES[sentinel] =
			"name: T\n\non:\n  push:\n\njobs:\n  t:\n    uses: a/b@v1\n    with:\n      valid: 1\n      bare-line-no-colon\n    secrets: inherit\n";
		try {
			const content = generateThinCallerContent(sentinel, { added: "x" });
			expect(content).toContain("valid: 1");
			expect(content).toContain("added: x");
			expect(content).not.toContain("bare-line-no-colon");
		} finally {
			delete WORKFLOW_TEMPLATES[sentinel];
		}
	});

	it("warns via the logger and returns base unchanged when no injection pattern matches", () => {
		const sentinel = "__test_no_pattern__";
		WORKFLOW_TEMPLATES[sentinel] = "name: Test\n\njobs:\n  test:\n    uses: some/action@v1\n";
		const warn = vi.fn();
		try {
			const result = generateThinCallerContent(sentinel, { key: "val" }, undefined, { warn });
			expect(warn).toHaveBeenCalledWith(
				expect.objectContaining({ template: sentinel }),
				expect.stringContaining("could not inject")
			);
			expect(result).toBe(WORKFLOW_TEMPLATES[sentinel]);
		} finally {
			delete WORKFLOW_TEMPLATES[sentinel];
		}
	});

	it("does not throw when no injection pattern matches and no logger is given", () => {
		const sentinel = "__test_no_pattern_no_logger__";
		WORKFLOW_TEMPLATES[sentinel] = "name: Test\n\njobs:\n  test:\n    uses: some/action@v1\n";
		try {
			expect(() => generateThinCallerContent(sentinel, { key: "val" })).not.toThrow();
		} finally {
			delete WORKFLOW_TEMPLATES[sentinel];
		}
	});

	it("inserts a paths block when the template has none, in order, deduped when empty", () => {
		const base = generateThinCallerContent("deploy");
		expect(generateThinCallerContent("deploy", undefined, [])).toBe(base);

		const content = generateThinCallerContent("deploy", undefined, ["src/**", ".storybook/**"]);
		expect(content).toContain("    paths:");
		expect(content.indexOf("- src/**")).toBeLessThan(content.indexOf("- .storybook/**"));
	});

	it("appends / deduplicates additionalPaths against an existing paths block", () => {
		const sentinel = "__test_with_paths__";
		WORKFLOW_TEMPLATES[sentinel] =
			"name: Test\n\non:\n  push:\n    branches: [main]\n    paths:\n      - docs/**\n  workflow_dispatch:\n\njobs:\n  test:\n    uses: some/action@v1\n    secrets: inherit\n";
		try {
			const appended = generateThinCallerContent(sentinel, undefined, ["extra/**"]);
			expect(appended).toContain("- docs/**");
			expect(appended).toContain("- extra/**");
			const deduped = generateThinCallerContent(sentinel, undefined, ["docs/**"]);
			expect([...deduped.matchAll(/- docs\/\*\*/g)]).toHaveLength(1);
		} finally {
			delete WORKFLOW_TEMPLATES[sentinel];
		}
	});

	it("applies both additionalPaths and withOverrides together", () => {
		const content = generateThinCallerContent("deploy", { type: "docs", name: "configs" }, ["docs/**"]);
		expect(content).toContain("- docs/**");
		expect(content).toContain("type: docs");
		expect(content).toContain("name: configs");
	});
});

describe("normalizeWorkflowWith", () => {
	it("strips preview", () => {
		expect(normalizeWorkflowWith({ preview: true, "run-unit": true })).toEqual({ "run-unit": true });
	});

	it("expands docs: true → type: docs", () => {
		expect(normalizeWorkflowWith({ docs: true })).toEqual({ type: "docs" });
	});

	it("expands a storybook array → type + storybook-projects JSON", () => {
		const out = normalizeWorkflowWith({ storybook: [{ name: "web", path: "apps/web" }, { name: "ui" }] });
		expect(out["type"]).toBe("storybook");
		expect(out["storybook-projects"]).toBe(
			JSON.stringify([
				{ name: "web", workingDir: "apps/web" },
				{ name: "ui", workingDir: "." },
			])
		);
	});

	it("joins a chromatic-projects entry's untraced array to a newline-separated string", () => {
		const out = normalizeWorkflowWith({
			"chromatic-projects": [{ tokenName: "WEB", untraced: ["a", "b"] }],
		});
		expect(out["chromatic-projects"]).toBe(JSON.stringify([{ tokenName: "WEB", untraced: "a\nb" }]));
	});

	it("joins a chromatic-projects entry's externals array to a newline-separated string", () => {
		const out = normalizeWorkflowWith({
			"chromatic-projects": [{ tokenName: "WEB", externals: ["adapters/**", "icons/**"] }],
		});
		expect(out["chromatic-projects"]).toBe(
			JSON.stringify([{ tokenName: "WEB", externals: "adapters/**\nicons/**" }])
		);
	});

	it("leaves a chromatic-projects entry without untraced untouched", () => {
		const out = normalizeWorkflowWith({ "chromatic-projects": [{ tokenName: "WEB" }] });
		expect(out["chromatic-projects"]).toBe(JSON.stringify([{ tokenName: "WEB" }]));
	});

	it("keeps type: docs when both docs and a storybook array are given", () => {
		const out = normalizeWorkflowWith({ docs: true, storybook: [{ name: "ui" }] });
		expect(out["type"]).toBe("docs");
		expect(out["storybook-projects"]).toBe(JSON.stringify([{ name: "ui", workingDir: "." }]));
	});

	it("JSON-stringifies plain array values", () => {
		expect(normalizeWorkflowWith({ paths: ["a", "b"] })).toEqual({ paths: '["a","b"]' });
	});
});

describe("deriveDeployPaths", () => {
	it("returns the org docs paths for docs: true", () => {
		expect(deriveDeployPaths({ docs: true })).toEqual([
			"docs/**",
			"astro.config.ts",
			"pnpm-workspace.yaml",
			"pnpm-lock.yaml",
		]);
	});

	it("returns a scoped glob for docs: { path }", () => {
		expect(deriveDeployPaths({ docs: { path: "site" } })).toEqual(["site/**"]);
		expect(deriveDeployPaths({ docs: { path: "." } })).toEqual([]);
	});

	it("returns src + .storybook for a root storybook project, scoped globs otherwise", () => {
		expect(deriveDeployPaths({ storybook: [{ path: "." }, { path: "apps/ui" }] })).toEqual([
			"src/**",
			".storybook/**",
			"apps/ui/**",
		]);
	});

	it("treats a storybook project with no path as root", () => {
		expect(deriveDeployPaths({ storybook: [{ name: "ui" }] })).toEqual(["src/**", ".storybook/**"]);
	});

	it("returns [] with no docs/storybook shorthand", () => {
		expect(deriveDeployPaths({ "run-build": true })).toEqual([]);
	});
});

describe("extractPreviewConfig", () => {
	it("returns null when preview is absent or a bare primitive", () => {
		expect(extractPreviewConfig({})).toBeNull();
		expect(extractPreviewConfig({ preview: 42 })).toBeNull();
		expect(extractPreviewConfig({ preview: "invalid" })).toBeNull();
		expect(extractPreviewConfig({ preview: true }, {})).toBeNull();
		expect(extractPreviewConfig({ preview: {} }, {})).toBeNull();
	});

	it("derives project (+ domain) from org context for preview: true", () => {
		expect(extractPreviewConfig({ preview: true }, { org: "acme", domain: "acme.dev" })).toEqual({
			project: "acme-preview",
			domain: "preview.acme.dev",
		});
		expect(extractPreviewConfig({ preview: true }, { org: "acme" })).toEqual({ project: "acme-preview" });
	});

	it("honours an explicit project / domain in the object form", () => {
		expect(
			extractPreviewConfig({ preview: { project: "my-preview" } }, { org: "acme", domain: "acme.dev" })
		).toEqual({ project: "my-preview", domain: "preview.acme.dev" });
		expect(
			extractPreviewConfig(
				{ preview: { project: "my-preview", domain: "custom.preview.dev" } },
				{ org: "acme", domain: "acme.dev" }
			)
		).toEqual({ project: "my-preview", domain: "custom.preview.dev" });
		expect(extractPreviewConfig({ preview: {} }, { org: "acme" })).toEqual({ project: "acme-preview" });
	});
});

describe("generateCombinedDeployContent", () => {
	it("emits both push and pull_request triggers", () => {
		const content = generateCombinedDeployContent({}, [], { project: "my-preview" });
		expect(content).toContain("push:");
		expect(content).toContain("pull_request:");
	});

	it("includes the paths block in both triggers when paths are provided", () => {
		const content = generateCombinedDeployContent({}, ["docs/**", "astro.config.ts"], { project: "my-preview" });
		expect([...content.matchAll(/paths:/g)].length).toBeGreaterThanOrEqual(2);
		expect(content).toContain("- docs/**");
	});

	it("forwards cloudflare-project into the preview job even when deployWith is empty", () => {
		const content = generateCombinedDeployContent({}, [], { project: "acme-preview" });
		expect(content).toContain("cloudflare-project: acme-preview");
		const previewSection = content.slice(content.indexOf("  deploy-preview:"));
		expect(previewSection).toContain("cloudflare-project: acme-preview");
	});

	it("emits the deploy with: block when deployWith is non-empty and serialises scalars", () => {
		const content = generateCombinedDeployContent(
			{ type: "docs", name: "acme", "run-unit": true, "run-storybook": false, "storybook-projects": '["a","b"]' },
			[],
			{ project: "p" }
		);
		expect(content).toContain("type: docs");
		expect(content).toContain("run-unit: true");
		expect(content).toContain("run-storybook: false");
		expect(content).toContain('storybook-projects: \'["a","b"]\'');
	});
});

/**
 * `none` < `read` < `write` -- GitHub's own ordering. A caller
 * granting a *stronger* level than a job requests is valid (sourcery
 * review: an exact-text match would wrongly reject that), so
 * permissions are compared by rank, not by string equality.
 */
const PERMISSION_RANK: Record<string, number> = { none: 0, read: 1, write: 2 };

/**
 * Finds every `permissions:` block in a workflow YAML string --
 * across any number of jobs, not just the first one (sourcery
 * review: a later job's own block would otherwise go unchecked) --
 * and returns the highest rank requested per key. A trailing `#
 * comment` on a real `key: level` line is stripped before matching
 * (sourcery review: a line like `pull-requests: read # why` was
 * silently skipped entirely by a `$`-anchored regex); a line that's
 * only a comment, even one that happens to contain `key: level` text,
 * is excluded by the same strip-then-match pass (sourcery review:
 * raw substring search over the whole block previously let a comment
 * masquerade as a real grant).
 */
function extractPermissionRanks(yaml: string): Map<string, number> {
	const ranks = new Map<string, number>();
	for (const block of yaml.matchAll(/^(?<indent>[ \t]*)permissions:\r?\n((?:\k<indent>[ \t]{2}.*\r?\n?)+)/gm)) {
		for (const line of block[2]!.split(/\r?\n/)) {
			const stripped = line.replace(/#.*$/, "").trim();
			const kv = /^([a-z][a-z-]*):\s*(none|read|write)$/.exec(stripped);
			if (!kv) continue;
			const rank = PERMISSION_RANK[kv[2]!]!;
			if (rank > (ranks.get(kv[1]!) ?? 0)) ranks.set(kv[1]!, rank);
		}
	}
	return ranks;
}

describe("thin caller permissions must be a superset of the reusable workflow's own job permissions", () => {
	it("check-preview's thin caller grants at least as much as the reusable workflow requests (holocron#1059 follow-up)", () => {
		// GitHub hard-fails the whole run at startup -- zero jobs
		// dispatched, no annotation anywhere but the run's own error
		// banner -- if a `uses:` job requests more than its caller
		// granted. Confirmed live: check-preview's reusable
		// workflow gained a job-level `pull-requests: read` for its
		// author-trust step (holocron#1058) without the thin caller
		// template being updated to match, and a real PR's
		// deployment_status run hit exactly that failure.
		const required = extractPermissionRanks(REUSABLE_WORKFLOWS["check-preview"]!);
		const granted = extractPermissionRanks(WORKFLOW_TEMPLATES["check-preview"]!);
		expect(required.size).toBeGreaterThan(0);
		for (const [key, requiredRank] of required) {
			expect(granted.get(key) ?? 0, `thin caller's grant for "${key}"`).toBeGreaterThanOrEqual(requiredRank);
		}
	});
});

describe("WORKFLOW_TEMPLATES['sync-issues']", () => {
	it("is a known workflow, scheduled hourly and on demand, that calls the reusable sync with the caller's secrets", () => {
		expect(KNOWN_WORKFLOWS.has("sync-issues")).toBe(true);
		const yaml = generateThinCallerContent("sync-issues");
		expect(yaml).toContain("cron:");
		expect(yaml).toContain("workflow_dispatch");
		expect(yaml).toContain("uses: theholocron/holocron/.github/workflows/sync-issues.yml@ci-v1");
		expect(yaml).toContain("secrets: inherit");
		expect(yaml).toContain("issues: write");
	});

	it("passes the task's endpoints to the reusable as its inputs", () => {
		const yaml = generateThinCallerContent("sync-issues", { from: "github", to: "linear:team=ENG", both: true });
		expect(yaml).toMatch(/with:\n\s+from: github\n\s+to: linear:team=ENG\n\s+both: true\n\s+secrets: inherit/);
	});
});

describe("WORKFLOW_TEMPLATES['check-notify']", () => {
	it("is a known workflow", () => {
		expect(KNOWN_WORKFLOWS.has("check-notify")).toBe(true);
	});

	it("is dispatch-only (it posts real messages) and calls the reusable check with the caller's secrets", () => {
		const yaml = generateThinCallerContent("check-notify");
		expect(yaml).toContain("workflow_dispatch");
		expect(yaml).not.toMatch(/\n {2}(push|pull_request|schedule):/);
		expect(yaml).toContain("uses: theholocron/holocron/.github/workflows/check-notify.yml@ci-v1");
		expect(yaml).toContain("secrets: inherit");
		expect(yaml).toContain("permissions: {}");
	});
});

describe("withCacheMode", () => {
	const job = "jobs:\n  a:\n    uses: o/.github/.github/workflows/a.yml@main\n    secrets: inherit\n";
	const capped =
		"jobs:\n  a:\n    uses: o/.github/.github/workflows/a.yml@main\n    cache-mode: read\n    secrets: inherit\n";

	it.each([
		"deployment_status",
		"issues",
		"issue_comment",
		"pull_request_target",
		"workflow_run",
		"discussion",
		"fork",
		"watch",
	])("caps the callee on a %s trigger (block mapping)", (trigger) => {
		expect(withCacheMode(`on: # yamllint disable-line rule:truthy\n  push:\n  ${trigger}:\n\n${job}`)).toContain(
			capped
		);
	});

	it("handles scalar and flow-list `on:` forms", () => {
		expect(withCacheMode(`on: issues\n\n${job}`)).toContain(capped);
		expect(withCacheMode(`on: [push, issue_comment]\n\n${job}`)).toContain(capped);
	});

	it("does not touch callers with only normal triggers", () => {
		for (const on of [
			"on:\n  pull_request:\n  push:\n  workflow_dispatch:\n",
			"on: push\n",
			"on: [push, pull_request]\n",
		]) {
			expect(withCacheMode(`${on}\n${job}`)).not.toContain("cache-mode");
		}
	});

	it("returns workflows without an `on:` block unchanged and never duplicates cache-mode", () => {
		expect(withCacheMode(job)).toBe(job);
		const already = `on:\n  issues:\n\n${capped}`;
		expect(withCacheMode(already)).toBe(already);
	});

	it("caps every reusable call in a multi-job caller", () => {
		const two = `on:\n  issues:\n\n${job}  b:\n    uses: o/.github/.github/workflows/b.yml@main\n`;
		expect(withCacheMode(two).match(/cache-mode: read/g)).toHaveLength(2);
	});

	it("is applied by generateThinCallerContent only for low-trust templates", () => {
		expect(generateThinCallerContent("greet")).toContain("    cache-mode: read\n");
		expect(generateThinCallerContent("check-preview")).toContain("    cache-mode: read\n");
		expect(generateThinCallerContent("typecheck")).not.toContain("cache-mode");
	});

	it("no shipped template other than the low-trust ones gets a cap", () => {
		const capped = Object.entries(WORKFLOW_TEMPLATES)
			.filter(([n]) => generateThinCallerContent(n).includes("cache-mode"))
			.map(([n]) => n)
			.sort();
		// `deploy-app` starts on `workflow_run`, which GitHub treats as low trust.
		expect(capped).toEqual(["check-preview", "deploy-app", "greet"]);
	});
});

describe("WORKFLOW_TEMPLATES['doctor-tokens']", () => {
	it("is a known workflow", () => {
		expect(KNOWN_WORKFLOWS.has("doctor-tokens")).toBe(true);
	});

	it("runs daily, after check-tokens, and by hand, read-only, through the reusable workflow", () => {
		const yaml = generateThinCallerContent("doctor-tokens");
		expect(yaml).toContain("schedule:");
		expect(yaml).toContain('cron: "41 6 * * *"');
		expect(yaml).toContain("workflow_dispatch: {}");
		expect(yaml).toContain("contents: read");
		expect(yaml).toContain("uses: theholocron/holocron/.github/workflows/");
		expect(yaml).toContain("secrets: inherit");
	});
});

describe("WORKFLOW_TEMPLATES['check-tokens']", () => {
	it("is a known workflow", () => {
		expect(KNOWN_WORKFLOWS.has("check-tokens")).toBe(true);
	});

	it("runs daily and by hand, read-only, through the reusable workflow", () => {
		const yaml = generateThinCallerContent("check-tokens");
		expect(yaml).toContain("schedule:");
		expect(yaml).toContain('cron: "17 6 * * *"');
		expect(yaml).toContain("workflow_dispatch: {}");
		expect(yaml).toContain("contents: read");
		expect(yaml).toContain("uses: theholocron/holocron/.github/workflows/check-tokens.yml@ci-v1");
		expect(yaml).toContain("secrets: inherit");
	});
});

describe("the lint:openapi caller (#3346)", () => {
	it("is in no default and passes the task's inputs to the reusable, a command and a path list included", () => {
		const caller = generateThinCallerContent(
			"lint:openapi",
			normalizeWorkflowWith({
				prepare: "pnpm exec tsx scripts/render-spec.ts",
				spec: "apps/api/.openapi-rendered.json",
				ruleset: ".spectral.yaml",
				paths: ["apps/api/", ".spectral.yaml"],
			})
		);
		expect(caller).toContain("uses: theholocron/holocron/.github/workflows/lint-openapi.yml@ci-v1");
		expect(caller).toContain("      prepare: pnpm exec tsx scripts/render-spec.ts\n");
		expect(caller).toContain("      spec: apps/api/.openapi-rendered.json\n");
		expect(caller).toContain("      ruleset: .spectral.yaml\n");
		expect(caller).toContain(`      paths: '["apps/api/",".spectral.yaml"]'\n`);
		expect(caller).toMatch(/with:[\s\S]*secrets: inherit/);
	});

	it("quotes a prepare command YAML would misread", () => {
		const caller = generateThinCallerContent("lint:openapi", {
			prepare: 'echo "a: b" && pnpm render',
			spec: "a.json",
		});
		expect(caller).toContain(String.raw`      prepare: "echo \"a: b\" && pnpm render"`);
	});

	it("names its check lint:openapi / Run spectral", () => {
		expect(WORKFLOW_CHECK_CONTEXTS["lint:openapi"]).toBe("lint:openapi / Run spectral");
	});
});
