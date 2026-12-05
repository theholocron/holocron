import { describe, expect, it } from "vitest";

import { blobSha } from "./blob-sha.js";

describe("blobSha", () => {
	it("matches `git hash-object` for text, the empty file and binary bytes", () => {
		expect(blobSha(Buffer.from("hello\n"))).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
		expect(blobSha(Buffer.alloc(0))).toBe("e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
		expect(blobSha(Buffer.from([0, 255, 1]))).toBe("046f393ee9d8a6a0754b8ddadce727b4ce35f272");
	});

	it("counts bytes, not characters", () => {
		expect(blobSha(Buffer.from("é"))).toBe("4b04fff51468d8ab5201ab02b725dc477bc7cb45");
	});
});
