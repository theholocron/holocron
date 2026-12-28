import type { FlagType, FlagValue } from "../../plugin/capabilities/index.js";

/**
 * Reads the text of `--value` as a flag value of its type: `true` or `false` for a boolean, a finite number, JSON for a
 * `json` flag, and the text itself for a string.
 *
 * @throws {Error} Saying what was expected, when the text is not of the type.
 */
export function parseFlagValue(type: FlagType, text: string): FlagValue {
	switch (type) {
		case "boolean":
			if (text === "true") return true;
			if (text === "false") return false;
			throw new Error(`a boolean flag takes true or false, got ${JSON.stringify(text)}`);
		case "number": {
			const n = Number(text);
			if (text.trim() === "" || !Number.isFinite(n))
				throw new Error(`a number flag takes a number, got ${JSON.stringify(text)}`);
			return n;
		}
		case "json": {
			let parsed: unknown;
			try {
				parsed = JSON.parse(text);
			} catch {
				throw new Error(`a json flag takes JSON, got ${JSON.stringify(text)}`);
			}
			if (typeof parsed !== "object" || parsed === null)
				throw new Error("a json flag takes a JSON object or array");
			return parsed as FlagValue;
		}
		case "string":
			return text;
	}
}
