import type { FlagType, FlagValue } from "../../plugin/capabilities/index.js";

/** A JSON text with object keys in sorted order, so two equal values give one string whatever order they were written in. */
function stable(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
	if (typeof value === "object" && value !== null) {
		const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
			a < b ? -1 : a > b ? 1 : 0
		);
		return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
	}
	return JSON.stringify(value) ?? "null";
}

/** Whether two flag values are equal; objects and arrays by content, in any key order. */
export function sameFlagValue(a: FlagValue | undefined, b: FlagValue | undefined): boolean {
	return stable(a) === stable(b);
}

/** Whether `list` holds `value`. */
export function hasFlagValue(list: readonly FlagValue[], value: FlagValue | undefined): boolean {
	return list.some((v) => sameFlagValue(v, value));
}

/** The allowed values of a flag: the declared list, or `false` and `true` for a `boolean` that declares none. */
export function allowedFlagValues(flag: { type: FlagType; values?: readonly FlagValue[] }): FlagValue[] {
	return flag.values ? [...flag.values] : flag.type === "boolean" ? [false, true] : [];
}

/** Whether `value` is of the type: a `json` flag takes an object or an array. */
export function matchesFlagType(type: FlagType, value: unknown): value is FlagValue {
	switch (type) {
		case "boolean":
			return typeof value === "boolean";
		case "string":
			return typeof value === "string";
		case "number":
			return typeof value === "number" && Number.isFinite(value);
		case "json":
			return typeof value === "object" && value !== null;
	}
}

/** A value for a person to read: strings in quotes, the rest as JSON. */
export function showFlagValue(value: FlagValue | undefined): string {
	/* v8 ignore next -- a default or a case the callers never leave out */
	return value === undefined ? "(not set)" : (JSON.stringify(value) ?? "null");
}
