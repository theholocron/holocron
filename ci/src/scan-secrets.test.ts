import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

const source = WORKFLOWS["scan:secrets"] ?? "";

/** The text of one job, up to the next job or the end of the file. */
function job(name: string): string {
	const m = new RegExp(`\\n {2}${name}:\\n([\\s\\S]*?)(?=\\n {2}[\\w-]+:\\n|$)`).exec(source);
	if (!m) throw new Error(`scan:secrets has no "${name}" job`);
	// Leave out comment lines: the comment above a job sits at the end of the one before it.
	return m[1]!
		.split("\n")
		.filter((l) => !/^\s*#/.test(l))
		.join("\n");
}

describe("scan:secrets workflow", () => {
	it("has one job, betterleaks, with no gitleaks and no advisory job left (#1573)", () => {
		expect(source.toLowerCase()).not.toContain("gitleaks");
		expect(source).not.toContain("advisory");
		expect(source).toContain("name: Run betterleaks");
		expect(source).not.toMatch(/\n {2}betterleaks:\n/);
	});

	it("fails closed: nothing in the job is allowed to fail", () => {
		expect(job("secret-detection")).not.toContain("continue-on-error");
		expect(job("secret-detection")).not.toContain("|| true");
		expect(job("secret-detection")).not.toMatch(/\|\|\s*status/);
	});

	it("installs one pinned release and checks its SHA-256 (#2452)", () => {
		const text = job("secret-detection");
		expect(text).toMatch(/BETTERLEAKS_VERSION: \d+\.\d+\.\d+\n/);
		expect(text).toMatch(/BETTERLEAKS_SHA256: [0-9a-f]{64}\n/);
		expect(text).toContain("sha256sum --check --strict");
		expect(text).not.toMatch(/releases\/latest|@latest/);
	});

	it("never pipes a download into a shell, which hid a 404 and left the scanner uninstalled (#2452)", () => {
		expect(job("secret-detection")).not.toMatch(/curl[^\n]*\|\s*(ba)?sh/);
	});

	it("scans the full history after the install, with the repo's config when it has one", () => {
		const text = job("secret-detection");
		const install = text.indexOf("- name: Install betterleaks");
		const scan = text.indexOf("betterleaks git");
		expect(install).toBeGreaterThan(-1);
		expect(scan).toBeGreaterThan(install);
		expect(text).toContain("fetch-depth: 0");
		expect(text).toContain("--config betterleaks.toml");
		expect(text).toContain("--confidence=medium");
	});
});
