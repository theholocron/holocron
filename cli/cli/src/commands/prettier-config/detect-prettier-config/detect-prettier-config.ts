import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { PRETTIER_PACKAGE, type PrettierConfigFound } from "../prettier-config.type.js";

const SCRIPT_EXTENSIONS = ["js", "cjs", "mjs", "ts", "cts", "mts"];

/** Every file name Prettier reads a config from, besides the `prettier` key of `package.json`. */
const PRETTIER_CONFIG_FILES: readonly string[] = [
	".prettierrc",
	...["json", "yaml", "yml", "json5", "toml", ...SCRIPT_EXTENSIONS].map((ext) => `.prettierrc.${ext}`),
	...SCRIPT_EXTENSIONS.map((ext) => `prettier.config.${ext}`),
];

/**
 * What a checkout has for Prettier: the `prettier` key of the root `package.json` (a string, or an object, which cannot
 * extend anything), then each file Prettier reads. A config "extends" Holocron's when it is the package's name or a
 * file that mentions it (an `.prettierrc` that references it, a module that imports it); overrides on top are allowed,
 * so the check is only that the package is named. Reads only; the first config found decides.
 *
 * @param repoRoot - The checkout's root.
 * @param packageJson - The root `package.json` text when the caller has it (`undefined` reads it, `null` means none).
 */
export async function detectPrettierConfig(
	repoRoot: string,
	packageJson?: string | null
): Promise<PrettierConfigFound> {
	const raw =
		packageJson === undefined
			? await readFile(join(repoRoot, "package.json"), "utf8").catch(() => null)
			: packageJson;
	if (raw !== null) {
		let key: unknown;
		try {
			key = (JSON.parse(raw) as { prettier?: unknown }).prettier;
		} catch {
			key = undefined;
		}
		if (key !== undefined) {
			return {
				found: true,
				source: "package.json#prettier",
				extendsHolocron: typeof key === "string" && key.startsWith(PRETTIER_PACKAGE),
			};
		}
	}
	for (const name of PRETTIER_CONFIG_FILES) {
		const text = await readFile(join(repoRoot, name), "utf8").catch(() => null);
		if (text !== null) return { found: true, source: name, extendsHolocron: text.includes(PRETTIER_PACKAGE) };
	}
	return { found: false };
}
