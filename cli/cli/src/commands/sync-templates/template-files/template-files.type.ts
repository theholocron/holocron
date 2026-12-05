import type { SourceFileMode } from "../../../plugin/index.js";

/** One file of a template folder, as it is published. */
export interface TemplateFile {
	/** The path from the template folder, with `/` separators. */
	path: string;
	/** `100755` for a file with the owner's execute bit, `120000` for a symbolic link, `100644` otherwise. */
	mode: SourceFileMode;
	/** The file's bytes, text or binary; for a symbolic link, the path it points at (not followed). */
	content: Buffer;
}
