import { describe, expect, it, vi } from "vitest";

import { captureIo } from "./__tests__/helpers";
import { defaultIo, emit } from "./output";

describe("emit", () => {
	it("prints JSON or the rendered line", () => {
		const io = captureIo();
		emit(io.io, true, { ok: true }, () => "human");
		emit(io.io, false, { ok: true }, () => "human");
		expect(io.stdout).toEqual(['{"ok":true}', "human"]);
	});
});

describe("defaultIo", () => {
	it("writes a line to stdout and stderr, and colours without changing the text", () => {
		const out = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
		const err = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
		defaultIo.stdout("a");
		defaultIo.stderr("b");
		expect(out).toHaveBeenCalledWith("a\n");
		expect(err).toHaveBeenCalledWith("b\n");
		out.mockRestore();
		err.mockRestore();
		for (const colour of Object.values(defaultIo.colors)) expect(colour("text")).toContain("text");
	});
});
