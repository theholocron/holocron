import { existsSync } from "node:fs";
import path from "node:path";

/**
 * The git checkout `dir` sits in or is: the nearest folder, `dir` first, then each parent, that has a `.git`. `undefined`
 * when none does. A repository cloned there would be nested in that checkout (the live proof of #2935 cloned into the
 * monorepo root), so `new repo` refuses.
 */
export function findCheckout(dir: string, exists: (p: string) => boolean = existsSync): string | undefined {
	let current = path.resolve(dir);
	for (;;) {
		if (exists(path.join(current, ".git"))) return current;
		const parent = path.dirname(current);
		if (parent === current) return undefined;
		current = parent;
	}
}
