import { createHash } from "node:crypto";

/** The git blob sha of some bytes: `sha1("blob <size>\0" + bytes)`, what `git hash-object` prints, so a file is compared with a tree entry without reading it. */
export function blobSha(bytes: Uint8Array): string {
	return createHash("sha1").update(`blob ${bytes.byteLength}\0`).update(bytes).digest("hex");
}
