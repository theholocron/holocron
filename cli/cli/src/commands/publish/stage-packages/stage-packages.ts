import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { parseStageId } from "../parse-stage-id.js";
import { parseStageList } from "../parse-stage-list.js";
import { redactToken } from "../redact-token.js";
import type { StagedPackage, StagePackagesInput, StagePackagesResult } from "./stage-packages.type.js";

/** The registry auth key npm reads from the environment, so the token never touches an `.npmrc`. */
export const NPM_AUTH_ENV_KEY = "npm_config_//registry.npmjs.org/:_authToken";

/**
 * Stages each package with `npm stage publish`: nothing becomes public until a maintainer approves it with 2FA. The
 * package is packed with `pnpm pack` first (npm would not rewrite `workspace:` ranges), and the tarball is staged. The
 * token is in the child environment for the stage calls only, and every message is redacted of it.
 */
export async function stagePackages(input: StagePackagesInput): Promise<StagePackagesResult> {
	const { exec, cwd, token } = input;
	const env = { [NPM_AUTH_ENV_KEY]: token };
	const staged: StagedPackage[] = [];
	// A rerun after a partial run finds what is already pending, so a package is never staged twice.
	const listed = await exec("npm", ["stage", "list"], { cwd, env });
	const pending = listed.exitCode === 0 ? parseStageList(listed.stdout) : [];
	const scratch = mkdtempSync(join(tmpdir(), "holocron-stage-"));
	try {
		for (const entry of input.entries) {
			const dir = resolve(cwd, entry.dir);
			const label = `${entry.name}@${entry.version}`;
			const already = pending.find((p) => p.name === entry.name && p.version === entry.version);
			if (already) {
				input.print(`  · ${label} is already staged (${already.id}); not uploading it again`);
				staged.push({ name: entry.name, version: entry.version, id: already.id, resumed: true });
				continue;
			}
			const pack = await exec("pnpm", ["pack", "--pack-destination", scratch], { cwd: dir });
			const tarball = pack.stdout
				.split("\n")
				.map((l) => l.trim())
				.filter((l) => l.endsWith(".tgz"))
				.pop();
			if (pack.exitCode !== 0 || !tarball) {
				const message = `pack failed for ${label}: ${redactToken(pack.stderr.trim() || pack.stdout.trim() || "no output", token)}`;
				input.print(`  ✗ ${message}`);
				return { ok: false, staged, message };
			}
			const result = await exec(
				"npm",
				["stage", "publish", resolve(dir, tarball), "--access", "public", "--tag", input.tag],
				{ cwd: dir, env }
			);
			const id = parseStageId(`${result.stdout}\n${result.stderr}`);
			if (result.exitCode !== 0 || !id) {
				const detail = redactToken(result.stderr.trim() || result.stdout.trim() || "no output", token);
				const message =
					result.exitCode === 0
						? `stage did not report an id for ${label}: ${detail}`
						: `stage failed for ${label} (exit ${result.exitCode}): ${detail}`;
				input.print(`  ✗ ${message}`);
				return { ok: false, staged, message };
			}
			staged.push({ name: entry.name, version: entry.version, id });
		}
		return { ok: true, staged };
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
}
