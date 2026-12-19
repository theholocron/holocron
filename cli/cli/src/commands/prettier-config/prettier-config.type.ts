/** The package every Holocron repo takes its Prettier config from (#3335). */
export const PRETTIER_PACKAGE = "@theholocron/prettier-config";

/** What a checkout has for Prettier, found by `detectPrettierConfig()`. */
export type PrettierConfigFound =
	/** No `prettier` key in `package.json`, no `.prettierrc*` and no `prettier.config.*`. */
	| { found: false }
	| {
			found: true;
			/** Where it is: `package.json#prettier` or the file's name. */
			source: string;
			/** Whether the config names `@theholocron/prettier-config` (the string form, or a file that references it). */
			extendsHolocron: boolean;
	  };
