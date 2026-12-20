import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

const deployPreview = WORKFLOWS["deploy-preview"] ?? "";
const checkPreview = WORKFLOWS["check-preview"] ?? "";

/** The `run:` script of the step with this `name:`, with its YAML indentation removed. */
function script(source: string, step: string): string {
	const start = source.indexOf(`- name: ${step}\n`);
	if (start < 0) throw new Error(`no step "${step}"`);
	const rest = source.slice(start);
	const run = /\n {8}run: \|\n([\s\S]*?)(?=\n {6}- |\n {2}[\w-]+:\n|$)/.exec(rest);
	if (!run) throw new Error(`step "${step}" has no run script`);
	return run[1]!
		.split("\n")
		.map((line) => line.replace(/^ {10}/, ""))
		.join("\n");
}

/** Runs a script with the given environment and returns its exit status, output and what it wrote to `GITHUB_OUTPUT`. */
function run(code: string, env: Record<string, string>) {
	const dir = mkdtempSync(join(tmpdir(), "preview-"));
	const output = join(dir, "out");
	writeFileSync(output, "");
	const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", code], {
		env: { PATH: process.env["PATH"] ?? "", ...env, GITHUB_OUTPUT: output },
		encoding: "utf8",
	});
	return { status: result.status, stdout: result.stdout, written: readFileSync(output, "utf8"), dir };
}

describe("deploy-preview hands the dns token to the preview domain steps (#3352)", () => {
	it("passes HOLOCRON_CLOUDFLARE_TOKEN to the deploy step and to the cleanup step", () => {
		const line =
			"HOLOCRON_CLOUDFLARE_TOKEN: ${{ secrets.HOLOCRON_CLOUDFLARE_TOKEN || secrets.CLOUDFLARE_API_TOKEN }}";
		expect(deployPreview.split(line)).toHaveLength(3);
		const deploy = deployPreview.slice(deployPreview.indexOf("- name: Deploy preview\n"));
		expect(deploy.indexOf(line)).toBeLessThan(deploy.indexOf("run deploy-preview"));
		const cleanup = deployPreview.slice(deployPreview.indexOf("- name: Delete the PR's Vercel previews"));
		expect(cleanup.indexOf(line)).toBeLessThan(cleanup.indexOf("deploy cleanup-preview"));
	});
});

describe("deploy-preview for another repository (#3357)", () => {
	it("takes the GitHub Environment as an input that defaults to Sentinel's, and names it nowhere else", () => {
		expect(deployPreview).toMatch(/\n {6}environment:\n[\s\S]*?default: sentinel-pr-preview\n/);
		expect(deployPreview.match(/sentinel-pr-preview/g)).toHaveLength(1);
		expect(deployPreview).toContain('-f environment="$ENVIRONMENT"');
		expect(deployPreview).toContain("ENVIRONMENT: ${{ inputs.environment }}");
	});

	it("keeps Sentinel's deployment wording without an app, and names the app in it with one", () => {
		expect(deployPreview).toContain('DESCRIPTION="Vercel Preview (file deploy)"');
		expect(deployPreview).toContain('if [ -n "$APP" ]; then DESCRIPTION="Vercel Preview ($APP)"; fi');
		expect(deployPreview).toMatch(/\n {6}app:\n[\s\S]*?default: ""\n/);
	});

	it("hands the pull request's head commit to the deploy script, not the merge commit", () => {
		expect(deployPreview).toContain("HOLOCRON_PREVIEW_REF: ${{ github.event.pull_request.head.sha }}");
	});

	describe("the cleanup's choice of deployments to close", () => {
		const jq = /\| (jq -r --arg desc[^\n]*? '\.\[\][^']*')/.exec(deployPreview)![1]!;
		const filter = /'(\.\[\][^']*)'/.exec(jq)![1]!;
		const deployments = JSON.stringify([
			{ id: 1, description: "Vercel Preview (file deploy)" },
			{ id: 2, description: "Vercel Preview (api)" },
			{ id: 3, description: "Vercel Preview (web)" },
		]);
		const ids = (app: string, desc: string) =>
			spawnSync("jq", ["-r", "--arg", "desc", desc, "--arg", "app", app, filter], {
				input: deployments,
				encoding: "utf8",
			}).stdout.trim();

		it("closes every deployment of the Environment when no app is named, as before", () => {
			expect(ids("", "Vercel Preview (file deploy)").split("\n")).toEqual(["1", "2", "3"]);
		});

		it("closes only the app's own when one is named", () => {
			expect(ids("api", "Vercel Preview (api)")).toBe("2");
		});
	});

	describe("the preview URL check", () => {
		const extract = script(deployPreview, "Extract and validate the preview URL");
		function check(url: string, suffixes = ".vercel.app") {
			const dir = mkdtempSync(join(tmpdir(), "log-"));
			const log = join(dir, "log");
			writeFileSync(log, `building\nready — ${url}\n`);
			return run(extract, { LOG_FILE: log, SUFFIXES: suffixes });
		}

		it("accepts a Vercel deployment and a branch URL by default", () => {
			expect(check("https://api-abc123-team.vercel.app").written).toBe(
				"url=https://api-abc123-team.vercel.app\n"
			);
			expect(check("https://api-git-main-team.vercel.app").status).toBe(0);
		});

		it("refuses a custom domain unless the caller lists it, and accepts it when listed", () => {
			expect(check("https://api.preview.example.dev").status).toBe(1);
			expect(check("https://api.preview.example.dev", ".vercel.app .preview.example.dev").status).toBe(0);
		});

		it("still refuses a userinfo trick, a lookalike host and an internal address, even with extra suffixes", () => {
			const suffixes = ".vercel.app .preview.example.dev";
			for (const url of [
				"https://x.vercel.app@127.0.0.1/",
				"https://evilvercel.app/",
				"https://api.preview.example.dev.evil.com/",
				"https://127.0.0.1/",
			]) {
				expect(check(url, suffixes).status).toBe(1);
			}
		});

		it("refuses a suffix that is just a top-level domain or is not a domain", () => {
			expect(check("https://a.dev", ".dev").status).toBe(1);
			expect(check("https://a.dev", "dev").status).toBe(1);
			expect(check("https://a.vercel.app", ".vercel.app; id").status).toBe(1);
		});
	});
});

describe("check-preview for another repository (#3357)", () => {
	const validate = script(checkPreview, "Validate the preview URL");
	const check = (url: string, suffixes?: string) =>
		run(validate, {
			CANDIDATE: url,
			...(suffixes === undefined ? { SUFFIXES: ".vercel.app" } : { SUFFIXES: suffixes }),
		});

	it("defaults to Vercel's domain, which a project's branch URL ends in", () => {
		expect(checkPreview).toMatch(/\n {6}url-suffixes:\n[\s\S]*?default: "\.vercel\.app"\n/);
		expect(check("https://rando-api-git-main-rando.vercel.app/").written).toBe(
			"url=https://rando-api-git-main-rando.vercel.app/\n"
		);
	});

	it("accepts a listed custom domain and refuses an unlisted one", () => {
		expect(check("https://api.preview.example.dev/", ".vercel.app .preview.example.dev").status).toBe(0);
		expect(check("https://api.preview.example.dev/").status).toBe(1);
	});

	it("keeps the safety checks whatever the list holds", () => {
		const suffixes = ".vercel.app .preview.example.dev";
		for (const url of ["https://x.vercel.app@127.0.0.1/", "https://127.0.0.1/", "http://localhost/", "not a url"]) {
			expect(check(url, suffixes).status).toBe(1);
		}
		expect(check("http://a.vercel.app/").status).toBe(1);
		expect(check("https://a.dev", ".dev").status).toBe(1);
	});
});
