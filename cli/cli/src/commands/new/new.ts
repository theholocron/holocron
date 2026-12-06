/**
 * `holocron new repo <type> <name>` — create a GitHub repo from a template and
 * bootstrap it by replacing all template-slug casing variants with the new
 * project name, then generate a `holocron.config.ts` from the answers given
 * during the interactive wizard.
 *
 * Flow:
 *   1. Preflight — resolve the admin token (none: stop, nothing created) and refuse a target inside another git checkout.
 *   2. Resolve type, name, description, homepage, vault/deployment/agent options.
 *   3. `Source.createRepoFromTemplate()` makes `<org>/<name>` from `<org>/<type>-template` (visibility and description
 *      in the same call), then `git clone` over HTTPS with the token in the child's environment, never in the URL
 *      → clones to `<cwd>/<name>/`, `origin` the plain URL
 *   4. Detect template slug from cloned package.json.
 *   5. Replace all casing variants of the slug across every text file.
 *   6. Replace `<description>` and `<homepage>` placeholders.
 *   7. Keep the template's own `holocron.config.ts` and set its repo fields from the wizard answers; a template
 *      with none gets one generated.
 *   8. Commit the patched files (-s for DCO).
 *   9. Unless --no-verify: `pnpm install`, then `sync` and `setup` of this same CLI in the new repo, the admin token
 *      in their environment (`HOLOCRON_ADMIN_TOKEN`), not on their command line, then `pnpm install` again so the
 *      lockfile matches the package.json that `sync` edited (#3008).
 *  10. Print next steps.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { DEFAULT_ORG } from "@theholocron/astromech";
import { createEnvLookup, PREFIX } from "@theholocron/env-utils/lookup";
import { walkFilesSync } from "@theholocron/fs-utils";
import { stringifyJson } from "@theholocron/json-utils";
import { resolveValue } from "@theholocron/kyber/secrets";
import { describeError } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { repoSlug } from "../../credentials-environments/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { collectPackageNames, resolveScope, scopeVariants } from "../rename-scope/index.js";
import { replaceVariants } from "../replace-variants/index.js";
import { cloneRepo } from "./clone-repo/index.js";
import { defaultExec } from "./default-exec/index.js";
import { findCheckout } from "./find-checkout/index.js";
import { loadCredentials } from "./load-credentials/index.js";
import { loadSource } from "./load-source/index.js";
import { missingAdminToken } from "./missing-admin-token/index.js";
import type { HolocronConfigOptions, NewReport, RunNewInput } from "./new.type.js";
import { patchHolocronConfig } from "./patch-holocron-config/index.js";

const env = createEnvLookup();

export class NewError extends Error {
	override name = "NewError";
}

// ── Case derivation ───────────────────────────────────────────────────

function cap(word: string): string {
	return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Derive all common casing variants of a kebab-case slug (e.g.
 * "cli-template") and map each to the corresponding form of a
 * kebab-case name (e.g. "my-tool").
 *
 * Returns search→replacement pairs, deduplicating single-word slugs
 * that would otherwise produce identical entries.
 */
export function deriveVariants(slug: string, name: string): Array<[string, string]> {
	const sw = slug.split("-");
	const nw = name.split("-");

	const pairs: Array<[string, string]> = [
		[slug, name],
		[sw.join("_"), nw.join("_")],
		[sw.join("_").toUpperCase(), nw.join("_").toUpperCase()],
		[sw.map(cap).join(""), nw.map(cap).join("")],
		[sw[0].toLowerCase() + sw.slice(1).map(cap).join(""), nw[0].toLowerCase() + nw.slice(1).map(cap).join("")],
		[sw.map(cap).join(" "), nw.map(cap).join(" ")],
	];

	const seen = new Set<string>();
	return pairs.filter(([s]) => {
		if (seen.has(s)) return false;
		seen.add(s);
		return true;
	});
}

// ── Input helpers ─────────────────────────────────────────────────────

/** Validate a repo name: must be lowercase kebab-case. Returns `true` on success or an error string. */
export function validateRepoName(v: string): true | string {
	return /^[a-z][a-z0-9-]*$/.test(v.trim()) ? true : "Must be lowercase kebab-case (e.g. my-tool)";
}

/** Parse a comma-separated topics string into a trimmed, non-empty array. */
export function parseTopics(raw: string | undefined): string[] {
	return raw
		? String(raw)
				.split(",")
				.map((t) => t.trim())
				.filter(Boolean)
		: [];
}

/**
 * Generate the content of `holocron.config.ts` for a newly-scaffolded repo.
 * Composes the `withNode()` and `withTypecheck()` capabilities from `@theholocron/cli/presets` as the baseline
 * and layers in the provider/agent choices made during the wizard.
 */
export function generateHolocronConfig(opts: HolocronConfigOptions): string {
	const lines: string[] = [
		`import { defineConfig } from "@theholocron/cli";`,
		`import { compose, withCapabilities } from "@theholocron/cli/presets";`,
		``,
		`const { withNode, withTypecheck } = withCapabilities;`,
		``,
		// `compose(withNode(), withTypecheck())` is the org baseline preset — the full
		// task manifest (lint/test/typecheck required, security/review/… ) rides
		// in via `...preset`, so `holocron setup` can derive CodeQL mode and the
		// required-check contexts. See theholocron/holocron#642.
		`const preset = compose(withNode(), withTypecheck());`,
		`export default defineConfig({`,
		`\t...preset,`,
	];

	if (opts.description) lines.push(`\tdescription: ${JSON.stringify(opts.description)},`);
	if (opts.homepage) lines.push(`\thomepage: ${JSON.stringify(opts.homepage)},`);

	const topics = opts.topics?.length ? opts.topics : [];
	const hasRuntimeOverride = opts.runtimeEnvironment != null && opts.runtimeEnvironment !== "node";
	const hasFullRepo = opts.org != null;

	if (hasFullRepo) {
		// Full explicit repo block when org is known (always the case from the CLI).
		const repoName = `${opts.org}/${opts.name}`;
		lines.push(`\trepo: {`);
		lines.push(`\t\t...preset.repo,`);
		lines.push(`\t\tname: ${JSON.stringify(repoName)},`);
		lines.push(`\t\tteams: [{ slug: "gatekeepers", permission: "maintain" }],`);
		lines.push(`\t\ttopics: ${JSON.stringify(topics)},`);
		if (opts.protection && opts.protection !== "strict") {
			lines.push(`\t\tprotection: ${JSON.stringify(opts.protection)},`);
		}
		const propParts: string[] = [];
		if (hasRuntimeOverride) propParts.push(`runtime_environment: ${JSON.stringify(opts.runtimeEnvironment)}`);
		if (opts.openSource === false) propParts.push(`open_source: false`);
		if (opts.usesExternalPackages === false) propParts.push(`uses_external_packages: false`);
		if (propParts.length > 0) {
			lines.push(`\t\tproperties: { ...preset.repo?.properties, ${propParts.join(", ")} },`);
		}
		lines.push(`\t},`);
	} else if (topics.length > 0 || hasRuntimeOverride) {
		lines.push(`\trepo: {`);
		lines.push(`\t\t...preset.repo,`);
		if (topics.length > 0) lines.push(`\t\ttopics: ${JSON.stringify(topics)},`);
		if (hasRuntimeOverride) {
			lines.push(
				`\t\tproperties: { ...preset.repo?.properties, runtime_environment: ${JSON.stringify(opts.runtimeEnvironment)} },`
			);
		}
		lines.push(`\t},`);
	}
	// else: `...preset` already carries `repo` — no explicit block needed.

	const hasVault = opts.vaultProvider && opts.vaultProvider !== "none";
	const hasDeployment = opts.deploymentProvider && opts.deploymentProvider !== "none";

	if (hasVault || hasDeployment) {
		lines.push(`\tproviders: {`);
		lines.push(`\t\t...preset.providers,`);
		if (opts.vaultProvider === "doppler") {
			const proj = JSON.stringify(opts.vaultProject ?? opts.name);
			const cfg = JSON.stringify(opts.vaultConfig ?? "dev");
			lines.push(`\t\tvault: ["doppler", { project: ${proj}, config: ${cfg} }],`);
		} else if (opts.vaultProvider === "1password") {
			const vault = JSON.stringify(opts.vaultProject ?? opts.name);
			lines.push(`\t\tvault: ["1password", { vault: ${vault} }],`);
		} else if (opts.vaultProvider === "infisical") {
			const proj = JSON.stringify(opts.vaultProject ?? opts.name);
			lines.push(`\t\tvault: ["infisical", { project: ${proj} }],`);
		}
		if (opts.deploymentProvider === "vercel") {
			lines.push(`\t\tdeployment: "vercel",`);
		}
		lines.push(`\t},`);
	}
	// else: `...preset` already carries `providers`.

	if (opts.agent && opts.agent !== "none") {
		lines.push(`\tagent: ${JSON.stringify(opts.agent)},`);
	}

	if (opts.skills?.length) {
		lines.push(`\tskills: ${JSON.stringify(opts.skills)},`);
	}

	lines.push(`});`);
	lines.push(``);

	return lines.join("\n");
}

// ── File discovery ────────────────────────────────────────────────────

const SKIP_DIRS = [".git", "node_modules", "dist", ".turbo"];

const defaultWalkFiles = (dir: string): string[] => walkFilesSync(dir, { skip: SKIP_DIRS });

function isBinary(content: string): boolean {
	for (let i = 0; i < Math.min(content.length, 8000); i++) {
		if (content.charCodeAt(i) === 0) return true;
	}
	return false;
}

// ── Patching ──────────────────────────────────────────────────────────

function patchFiles(
	dir: string,
	variants: Array<[string, string]>,
	description: string | undefined,
	homepage: string | undefined,
	runtimeEnvironment: string | undefined,
	print: (line: string) => void,
	readFn: (p: string) => string,
	writeFn: (p: string, c: string) => void,
	walkFn: (d: string) => string[]
): string[] {
	const patched: string[] = [];
	for (const filepath of walkFn(dir)) {
		let content: string;
		try {
			content = readFn(filepath);
		} catch {
			continue;
		}
		if (isBinary(content)) continue;

		const original = content;
		// One pass, so a new name that contains the template's slug is not grown by the next variant (#3050).
		content = replaceVariants(content, variants);
		if (description !== undefined) {
			content = content.split("<description>").join(description);
			// Also replace the content of <!-- holocron:description --> blocks so
			// the README description marker is updated even when the template has
			// real prose rather than a bare <description> placeholder.
			content = content.replace(
				/(<!-- holocron:description -->)[\s\S]*?(<!-- \/holocron:description -->)/g,
				`$1\n${description}\n$2`
			);
		}
		if (homepage !== undefined) {
			content = content.split("<homepage>").join(homepage);
		}
		if (runtimeEnvironment !== undefined) {
			content = content.split("<runtime_environment>").join(runtimeEnvironment);
		}
		// Strip template-only blocks — sections relevant only to the template
		// repo itself (e.g. "Getting Started" scaffolding instructions) that
		// should not appear in projects generated from the template.
		content = content.replace(
			/\n?<!-- holocron:template-only -->[\s\S]*?<!-- \/holocron:template-only -->\n?/g,
			""
		);

		if (content !== original) {
			writeFn(filepath, content);
			print(`  ✓ ${path.relative(dir, filepath)}`);
			patched.push(filepath);
		}
	}
	return patched;
}

// ── Defaults ──────────────────────────────────────────────────────────

function keychainLookup(key: string): string | undefined {
	const result = spawnSync("security", ["find-generic-password", "-s", "com.theholocron.cli", "-a", key, "-w"], {
		encoding: "utf8",
	});
	return result.status === 0 ? result.stdout?.trim() || undefined : undefined;
}

function defaultReadFile(filepath: string): string {
	return readFileSync(filepath, "utf-8");
}

function defaultWriteFile(filepath: string, content: string): void {
	mkdirSync(path.dirname(filepath), { recursive: true });
	writeFileSync(filepath, content, "utf-8");
}

// ── Orchestrator ──────────────────────────────────────────────────────

/** The second install, after `sync` and `setup` edited package.json; a failure is a warning, the repo is made. */
function refreshLockfile(execFn: typeof defaultExec, repoDir: string, print: (line: string) => void): void {
	print("");
	print("  Updating pnpm-lock.yaml to match package.json…");
	try {
		execFn("pnpm", ["install"], { cwd: repoDir, stdio: "inherit", cleanEnv: true });
	} catch (err) {
		print(`  ✗ pnpm install failed (${errorMessage(err)}) — run it by hand: cd ${repoDir} && pnpm install`);
	}
}

export async function runNew(input: RunNewInput): Promise<NewReport> {
	const cwd = path.resolve(input.cwd ?? process.cwd());
	const org = input.org ?? DEFAULT_ORG;
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const execFn = input.exec ?? defaultExec;
	const readFn = input.readFile ?? defaultReadFile;
	const writeFn = input.writeFile ?? defaultWriteFile;
	const walkFn = input.walkFiles ?? defaultWalkFiles;
	const self = input.selfCommand ?? [process.execPath, process.argv[1]];

	// The admin token comes first, before anything is created, on a dry run too: a repository made without it has
	// no workflows, because `sync` cannot run (#3052). `--token`, then the environment, `.env` and the credentials
	// providers, then the keyring.
	let slug: string | undefined;
	if (input.token === undefined) {
		// Nothing else loads the `credentials` providers for this command, so a token held in 1Password is read here (#3061).
		({ slug } = await (input.loadCredentials ?? loadCredentials)({ dir: input.configDir ?? cwd, org: input.org }));
	} else {
		// A token passed on the command line still leaves the children needing the Environments of this repository (#3071).
		slug = await (input.repoSlug ?? repoSlug)(input.configDir ?? cwd).catch(() => undefined);
	}
	const adminToken =
		input.token ?? resolveValue(["ADMIN_TOKEN"], undefined, { prefix: PREFIX }) ?? keychainLookup("github.admin");
	if (!adminToken) throw new NewError(missingAdminToken(slug));

	const scope = resolveScope(input.scope, org);

	const templateRepo = `${org}/${input.type}-template`;
	const newRepo = `${org}/${input.name}`;
	const repoDir = path.join(cwd, input.name);
	logger.info({ repo: newRepo, template: templateRepo, dryRun: input.dryRun || undefined }, "new: start");

	// A clone inside another checkout would be nested in it (the proof of #2935 cloned into the monorepo root): refuse
	// before anything is created, on a dry run too.
	const enclosing = (input.findCheckout ?? findCheckout)(cwd);
	if (enclosing) {
		throw new NewError(
			`\`${cwd}\` is inside the git checkout \`${enclosing}\`, and a new repo cloned there would be nested in it. Run it from a folder that is not in a checkout, or pass --dir <folder>.`
		);
	}

	if (input.dryRun) {
		print(`  Would create ${newRepo} from template ${templateRepo}`);
		print(`  Would clone to ${repoDir}`);
		print(`  Would patch all casing variants of "${input.type}-template" → "${input.name}"`);
		print(`  Would move the template's packages from @${DEFAULT_ORG}/ to @${scope}/`);
		if (input.description) print(`  Would replace <description> → "${input.description}"`);
		if (input.homepage) print(`  Would replace <homepage> → "${input.homepage}"`);
		if (input.runtimeEnvironment) print(`  Would replace <runtime_environment> → "${input.runtimeEnvironment}"`);
		print(`  Would generate holocron.config.ts`);
		if (!input.noVerify) print(`  Would run holocron sync in ${repoDir}`);
		logger.info({ repo: newRepo, status: "dry-run" }, "new: done");
		return { status: "dry-run" };
	}

	if (existsSync(repoDir)) {
		throw new NewError(`\`${repoDir}\` already exists — delete it or pick a different name.`);
	}

	const loaded = input.source
		? { source: input.source }
		: await loadSource({ org, name: input.name, cwd, token: adminToken });
	if ("problem" in loaded) throw new NewError(loaded.problem);
	const { source } = loaded;
	if (!source.createRepoFromTemplate) {
		throw new NewError(
			`the ${source.providerName} source provider cannot create a repository from a template (it has no createRepoFromTemplate), so nothing was created.`
		);
	}

	print(`  Creating ${newRepo} from template ${templateRepo}…`);
	let created: { fullName: string; cloneUrl: string };
	try {
		// The visibility and the description are part of the call; the description is the person's, not the template's.
		created = await source.createRepoFromTemplate({
			template: templateRepo,
			owner: org,
			name: input.name,
			private: !input.openSource,
			description: input.description,
		});
	} catch (err) {
		throw new NewError(`creating ${newRepo} failed: ${describeError(err)}`);
	}

	print(`  Cloning ${created.fullName} to ${repoDir}…`);
	try {
		cloneRepo({ cloneUrl: created.cloneUrl, repoDir, cwd, token: adminToken, exec: execFn });
	} catch (err) {
		throw new NewError(
			`${created.fullName} was created, but cloning it failed: ${errorMessage(err)}. Clone it by hand: git clone ${created.cloneUrl}`
		);
	}

	if (input.isTemplate) {
		try {
			// `gh` takes the token from its environment, so it needs no login of its own.
			execFn("gh", ["repo", "edit", newRepo, "--template=true"], {
				cwd,
				stdio: "inherit",
				env: { GH_TOKEN: adminToken },
			});
		} catch {
			// non-fatal — template flag can be set manually in repo settings
		}
	}

	// Detect template slug from cloned package.json
	let templateSlug = `${input.type}-template`;
	const pkgJsonPath = path.join(repoDir, "package.json");
	// Read through `readFn`, as the rest of the scaffolding does, so what the template holds is what decides.
	const canRead = (file: string): boolean => {
		try {
			readFn(file);
			return true;
		} catch {
			return false;
		}
	};
	const hasPackageJson = canRead(pkgJsonPath);
	const hasJsonConfig = canRead(path.join(repoDir, "holocron.config.json"));
	const tsConfigPath = path.join(repoDir, "holocron.config.ts");
	const hasTsConfig = canRead(tsConfigPath);
	if (existsSync(pkgJsonPath)) {
		try {
			const pkg = JSON.parse(readFn(pkgJsonPath)) as { name?: string };
			if (typeof pkg.name === "string") {
				templateSlug = pkg.name.split("/").at(-1) || templateSlug;
			}
		} catch {
			// fall back to derived slug
		}
	}

	print(`  Detected template slug: ${templateSlug}`);
	print(`  Patching files…`);

	const variants = deriveVariants(templateSlug, input.name);
	// Prepend the full org/slug pair so GitHub URLs and scoped package names
	// use the correct org. Must come before the slug-only pairs so it takes
	// priority — e.g. "@theholocron/node-template" becomes "@<org>/<name>"
	// rather than "@theholocron/<name>". The templates are owned by the default org whatever org the new repo goes to.
	variants.unshift([`${DEFAULT_ORG}/${templateSlug}`, `${org}/${input.name}`]);
	// The packages the template ships (`@theholocron/package-a`, `...-template-site`) take the new scope; a dependency
	// on a package of ours (`@theholocron/eslint-config`) is not one of them and stays. They come before the pair above.
	variants.unshift(
		...scopeVariants({
			packageNames: collectPackageNames({
				dir: repoDir,
				walkFiles: walkFn,
				readFile: readFn,
				templateScope: DEFAULT_ORG,
			}),
			templateSlug,
			name: input.name,
			scope,
			templateScope: DEFAULT_ORG,
		})
	);
	const filesPatched = patchFiles(
		repoDir,
		variants,
		input.description,
		input.homepage,
		input.runtimeEnvironment,
		print,
		readFn,
		writeFn,
		walkFn
	);

	print(`  ${filesPatched.length} file${filesPatched.length === 1 ? "" : "s"} patched`);

	// Always overwrite description and homepage in package.json directly,
	// regardless of whether the template used placeholders or real values.
	if (input.description !== undefined || input.homepage !== undefined) {
		try {
			const raw = readFn(pkgJsonPath);
			const pkg = JSON.parse(raw) as Record<string, unknown>;
			if (input.description !== undefined) pkg["description"] = input.description;
			if (input.homepage !== undefined) pkg["homepage"] = input.homepage;
			writeFn(pkgJsonPath, stringifyJson(pkg, { like: raw }));
			print(`  ✓ package.json (description/homepage)`);
		} catch {
			// non-fatal — placeholder replacement already covered it
		}
	}

	// Update the root tsconfig.json "display" field by parsing the JSON directly
	// rather than relying on a <display_name> placeholder. Templates can use their
	// real human-readable display name; we always overwrite it with the title-case
	// of the new repo name on scaffolding.
	const displayName = input.name.split("-").map(cap).join(" ");
	const rootTsconfigPath = path.join(repoDir, "tsconfig.json");
	try {
		const rawTsconfig = readFn(rootTsconfigPath);
		const tsconfig = JSON.parse(rawTsconfig) as Record<string, unknown>;
		if (typeof tsconfig["display"] === "string") {
			tsconfig["display"] = displayName;
			writeFn(rootTsconfigPath, stringifyJson(tsconfig, { like: rawTsconfig }));
			print(`  ✓ tsconfig.json (display)`);
		}
	} catch {
		// non-fatal — no tsconfig or no display field
	}

	// A template with its own `holocron.config.json` (one with no `package.json`, which cannot load the TypeScript
	// format) keeps it: a `holocron.config.ts` next to it would be read first and replace its tasks and settings.
	// A template's own `holocron.config.ts` is kept too, with only the repo-specific fields set (#3010).
	const configOptions: HolocronConfigOptions = {
		name: input.name,
		type: input.type,
		org,
		description: input.description,
		homepage: input.homepage,
		vaultProvider: input.vaultProvider,
		vaultProject: input.vaultProject,
		vaultConfig: input.vaultConfig,
		deploymentProvider: input.deploymentProvider,
		agent: input.agent,
		runtimeEnvironment: input.runtimeEnvironment,
		protection: input.protection,
		openSource: input.openSource,
		usesExternalPackages: input.usesExternalPackages,
		topics: input.topics,
		skills: input.skills,
	};
	if (hasJsonConfig) {
		print(`  Kept holocron.config.json`);
	} else if (hasTsConfig) {
		try {
			writeFn(tsConfigPath, patchHolocronConfig(readFn(tsConfigPath), configOptions));
		} catch (err) {
			throw new NewError(`holocron.config.ts of the template: ${errorMessage(err)}`);
		}
		print(`  Kept holocron.config.ts, set its repo fields`);
	} else {
		writeFn(tsConfigPath, generateHolocronConfig(configOptions));
		print(`  Generated holocron.config.ts`);
	}

	execFn("git", ["add", "-A"], { cwd: repoDir, stdio: "inherit" });
	execFn("git", ["commit", "-s", "-m", `chore: bootstrap from ${templateSlug}`], {
		cwd: repoDir,
		stdio: "inherit",
	});

	if (!input.noVerify) {
		print("");
		print("  Installing dependencies…");
		if (!hasPackageJson) {
			// A template with no package.json (`base`) has nothing for pnpm to install, and pnpm fails on it.
			print("  No package.json: skipping pnpm install");
		} else {
			try {
				// The install runs the lifecycle scripts of every dependency: they get no credential variables.
				execFn("pnpm", ["install"], { cwd: repoDir, stdio: "inherit", cleanEnv: true });
			} catch (err) {
				print(`  ✗ pnpm install failed — ${errorMessage(err)}`);
				return {
					status: "fail",
					repoDir,
					filesPatched,
					message: "pnpm install failed; inspect output above",
				};
			}
		}

		// The children get it through their environment, never on their command line, where `ps` would show it.
		const tokenEnv: Record<string, string> = { HOLOCRON_ADMIN_TOKEN: adminToken };
		// The new repository has no Environments yet: the children read the ones of the repository this ran in (#3071).
		if (slug !== undefined) tokenEnv["HOLOCRON_CREDENTIALS_REPO"] = slug;

		// Org token: drives team assignments and custom properties.
		// Skip keychain if already in env (subprocess inherits it anyway).
		if (!env.get("HOLOCRON_ORG_TOKEN")) {
			const orgToken = resolveValue(["ORG_TOKEN"], undefined, { prefix: PREFIX }) ?? keychainLookup("github.org");
			if (orgToken) tokenEnv["HOLOCRON_ORG_TOKEN"] = orgToken;
		}

		// Deploy token: drives GitHub Pages configuration.
		if (!env.get("HOLOCRON_DEPLOY_TOKEN")) {
			const deployToken =
				resolveValue(["DEPLOY_TOKEN"], undefined, { prefix: PREFIX }) ?? keychainLookup("github.deploy");
			if (deployToken) tokenEnv["HOLOCRON_DEPLOY_TOKEN"] = deployToken;
		}

		const manualSync = `cd ${repoDir} && holocron sync`;
		print("");
		print("  Running holocron sync…");
		try {
			execFn(self[0], [...self.slice(1), "sync"], {
				cwd: repoDir,
				stdio: "inherit",
				env: tokenEnv,
			});
		} catch (err) {
			print(`  ✗ holocron sync failed (${errorMessage(err)}) — run it by hand: ${manualSync}`);
		}

		print("");
		print("  Running holocron setup…");
		try {
			// The same CLI that is scaffolding, as `sync` above, not whatever `holocron` is first on PATH.
			execFn(self[0], [...self.slice(1), "setup"], { cwd: repoDir, stdio: "inherit", env: tokenEnv });
		} catch {
			print("  ✗ holocron setup failed — run it manually after checking your config");
		}

		// Last, after every step that edits package.json: sync adds `turbo`, and a lockfile written before that fails
		// every CI job at Setup with ERR_PNPM_OUTDATED_LOCKFILE (#3008).
		if (hasPackageJson) refreshLockfile(execFn, repoDir, print);
	}

	print("");
	print(`  Scaffolded ${newRepo} (${filesPatched.length} file${filesPatched.length === 1 ? "" : "s"} patched).`);
	print("");
	print("  Next:");
	print(`    1. cd ${repoDir}`);
	if (input.noVerify) {
		print(`    2. pnpm install`);
		print(`    3. holocron sync   # thin callers, org AGENTS.md block, generated files`);
		print(`    4. holocron setup  # wire up secrets, teams, labels, etc.`);
		print(`    5. pnpm install    # again: sync edits package.json, and the lockfile has to match it`);
		print(`    6. git push -u origin HEAD`);
	} else {
		print(`    2. git push -u origin HEAD`);
	}

	logger.info({ repo: newRepo, repoDir, filesPatched, status: "ok" }, "new: done");
	return { status: "ok", repoDir, filesPatched };
}
