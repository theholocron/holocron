import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { realCouncilIo } from "./real-council-io.js";

let dir: string;
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("realCouncilIo", () => {
	it("reads, writes and tells the kinds of path apart on a real disk", () => {
		dir = mkdtempSync(join(tmpdir(), "council-io-"));
		expect(realCouncilIo.home()).toBe(homedir());
		const nested = join(dir, "a", "b");
		realCouncilIo.mkdir(nested);
		const file = join(nested, "x.js");
		realCouncilIo.write(file, new Uint8Array([104, 105]));
		expect(readFileSync(file, "utf8")).toBe("hi");
		expect(Buffer.from(realCouncilIo.read(file)!).toString()).toBe("hi");
		expect(realCouncilIo.read(join(dir, "nope"))).toBeUndefined();
		expect(realCouncilIo.kind(nested)).toBe("directory");
		expect(realCouncilIo.kind(file)).toBe("file");
		expect(realCouncilIo.kind(join(dir, "nope"))).toBe("missing");
		expect(realCouncilIo.isDirectory(nested)).toBe(true);
		expect(realCouncilIo.isDirectory(file)).toBe(false);
		expect(realCouncilIo.isDirectory(join(dir, "nope"))).toBe(false);
	});

	it("reports a symbolic link as a link, and a link to a folder as a folder", () => {
		dir = mkdtempSync(join(tmpdir(), "council-io-"));
		mkdirSync(join(dir, "real"));
		writeFileSync(join(dir, "f"), "x");
		symlinkSync(join(dir, "real"), join(dir, "link"));
		expect(realCouncilIo.kind(join(dir, "link"))).toBe("link");
		expect(realCouncilIo.isDirectory(join(dir, "link"))).toBe(true);
	});
});
