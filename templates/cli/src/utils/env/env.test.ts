import * as fs from "node:fs";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { writeEnv } from "./env.js";

vi.mock("node:fs");

beforeEach(() => {
	vi.clearAllMocks();
});

afterEach(() => {
	vi.restoreAllMocks();
});

const ENV_PATH = `${process.cwd()}/.env`;

/** What the last write put in the temporary file, which is renamed over `.env`. */
function written(writeSpy: { mock: { calls: unknown[][] } }): string {
	return writeSpy.mock.calls[0]?.[1] as string;
}

function fileExists(contents: string | null, mode = 0o644): void {
	vi.spyOn(fs, "existsSync").mockReturnValue(contents !== null);
	if (contents !== null) {
		vi.spyOn(fs, "readFileSync").mockReturnValue(contents);
		vi.spyOn(fs, "statSync").mockReturnValue({ mode: 0o100000 | mode } as fs.Stats);
	}
}

describe("writeEnv", () => {
	it("writes new env vars to a temporary file and renames it over .env", () => {
		fileExists(null);
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
		const renameSpy = vi.spyOn(fs, "renameSync").mockImplementation(() => {});

		const [err, ok] = writeEnv({ FOO: "bar" });

		expect(err).toBeNull();
		expect(ok).toBe(true);
		const tmp = writeSpy.mock.calls[0]?.[0] as string;
		expect(tmp).not.toBe(ENV_PATH);
		expect(tmp.startsWith(ENV_PATH)).toBe(true);
		expect(writeSpy).toHaveBeenCalledWith(tmp, "FOO=bar\n", { mode: 0o600 });
		expect(renameSpy).toHaveBeenCalledWith(tmp, ENV_PATH);
	});

	it("merges with existing env vars", () => {
		fileExists("EXISTING=value\n");
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
		vi.spyOn(fs, "renameSync").mockImplementation(() => {});

		writeEnv({ NEW: "thing" });

		expect(written(writeSpy)).toBe("EXISTING=value\nNEW=thing\n");
	});

	it("overwrites an existing key where it stands", () => {
		fileExists("A=1\nKEY=old\nB=2\n");
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
		vi.spyOn(fs, "renameSync").mockImplementation(() => {});

		writeEnv({ KEY: "new" });

		expect(written(writeSpy)).toBe("A=1\nKEY=new\nB=2\n");
	});

	it("keeps comments, blank lines and the file's own mode", () => {
		fileExists("# the app\n\nA=1 # inline\n", 0o640);
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
		vi.spyOn(fs, "renameSync").mockImplementation(() => {});

		writeEnv({ B: "2" });

		expect(written(writeSpy)).toBe("# the app\n\nA=1 # inline\nB=2\n");
		expect(writeSpy.mock.calls[0]?.[2]).toEqual({ mode: 0o640 });
	});

	it("refuses a value with a line break, so it cannot become a variable of its own", () => {
		fileExists(null);
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});

		const [err, ok] = writeEnv({ KEY: "a\nINJECTED=1" });

		expect(ok).toBe(false);
		expect(err?.message).toContain("line break");
		expect(writeSpy).not.toHaveBeenCalled();
	});

	it("refuses a name that is not a variable name", () => {
		fileExists(null);
		const writeSpy = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});

		const [err, ok] = writeEnv({ "A=B\nC": "x" });

		expect(ok).toBe(false);
		expect(err?.message).toContain("Invalid variable name");
		expect(writeSpy).not.toHaveBeenCalled();
	});

	it("returns an error and never renames when writeFileSync throws", () => {
		fileExists("KEEP=me\n");
		vi.spyOn(fs, "writeFileSync").mockImplementation(() => {
			throw new Error("disk full");
		});
		const renameSpy = vi.spyOn(fs, "renameSync").mockImplementation(() => {});
		const rmSpy = vi.spyOn(fs, "rmSync").mockImplementation(() => {});

		const [err, ok] = writeEnv({ X: "y" });

		expect(ok).toBe(false);
		expect(err).toBeInstanceOf(Error);
		expect(err?.message).toBe("disk full");
		expect(renameSpy).not.toHaveBeenCalled();
		expect(rmSpy).toHaveBeenCalled();
	});
});
