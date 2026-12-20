import { basename } from "node:path";

import type { CompletionShell } from "../completion.type.js";

/** The supported shell named by `$SHELL` (`/bin/zsh` is `zsh`), or `undefined` when it is unset or not supported. */
export const detectShell = (shellVariable: string | undefined): CompletionShell | undefined => {
	const name = shellVariable ? basename(shellVariable) : "";
	return name === "bash" || name === "zsh" ? name : undefined;
};
