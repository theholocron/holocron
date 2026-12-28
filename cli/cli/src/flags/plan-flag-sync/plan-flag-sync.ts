import { allowedFlagValues, hasFlagValue, showFlagValue } from "../flag-values/index.js";
import type { FlagSyncAction, PlanFlagSyncInput } from "./plan-flag-sync.type.js";

/**
 * Decides what `sync flags` does for one app, and does nothing itself.
 *
 * A flag the provider lacks is created with its starting values. One it holds gets its description and its allowed
 * values brought to the declaration, and **nothing else**: a current value is never compared with `initial`, so a value
 * switched in the dashboard is never undone. A value is removed from the allowed list only when no environment serves
 * it now, else the flag is a failure that names the environment. A different type, an archived flag and a starting
 * value missing for an environment are failures that change nothing. A flag the provider holds and the config does
 * not name is an `info` row, never touched.
 */
export function planFlagSync({ declared, held, environments }: PlanFlagSyncInput): FlagSyncAction[] {
	const byKey = new Map(held.map((f) => [f.key, f]));
	const actions: FlagSyncAction[] = [];
	for (const flag of declared) {
		const key = flag.key;
		const exists = byKey.get(key);
		const values = allowedFlagValues(flag);
		if (!exists) {
			const missing = environments.filter((e) => !(e in flag.initial));
			const unknown = Object.keys(flag.initial).filter((e) => !environments.includes(e));
			if (missing.length > 0 || unknown.length > 0) {
				const problems = [
					...(missing.length > 0 ? [`no starting value for ${missing.join(", ")}`] : []),
					...(unknown.length > 0 ? [`the provider has no environment ${unknown.join(", ")}`] : []),
				];
				actions.push({ kind: "fail", key, message: `cannot make it: ${problems.join("; ")}` });
				continue;
			}
			actions.push({
				kind: "create",
				key,
				flag: {
					key,
					type: flag.type,
					values,
					...(flag.description === undefined ? {} : { description: flag.description }),
					initial: flag.initial,
				},
			});
			continue;
		}
		if (exists.archived) {
			actions.push({ kind: "fail", key, message: "it is archived at the provider; restore it there first" });
			continue;
		}
		if (exists.type !== flag.type) {
			actions.push({
				kind: "fail",
				key,
				message: `the provider holds it as a ${exists.type}, the config declares a ${flag.type}; a type cannot be changed without losing values`,
			});
			continue;
		}
		const removed = exists.values.filter((v) => !hasFlagValue(values, v));
		const inUse = removed.flatMap((v) =>
			Object.entries(exists.current)
				.filter(([, current]) => hasFlagValue([v], current))
				.map(([environment]) => `${showFlagValue(v)} (served in ${environment})`)
		);
		if (inUse.length > 0) {
			actions.push({
				kind: "fail",
				key,
				message: `the config no longer allows ${inUse.join(", ")}; switch the environment off it first, or keep the value`,
			});
			continue;
		}
		const added = values.filter((v) => !hasFlagValue(exists.values, v));
		const change: { description?: string; values?: typeof values } = {};
		const summary: string[] = [];
		if (flag.description !== undefined && flag.description !== exists.description) {
			change.description = flag.description;
			summary.push("description");
		}
		if (added.length > 0 || removed.length > 0) {
			change.values = values;
			summary.push(
				[
					/* v8 ignore next -- a default or a case the callers never leave out */
					added.length > 0 ? `allow ${added.map(showFlagValue).join(", ")}` : "",
					removed.length > 0 ? `stop allowing ${removed.map(showFlagValue).join(", ")}` : "",
				]
					.filter(Boolean)
					.join(" and ")
			);
		}
		actions.push(
			summary.length === 0 ? { kind: "ok", key } : { kind: "update", key, change, summary: summary.join("; ") }
		);
	}
	const declaredKeys = new Set(declared.map((f) => f.key));
	for (const flag of held) {
		if (!declaredKeys.has(flag.key) && !flag.archived) {
			actions.push({
				kind: "info",
				key: flag.key,
				message: "the provider holds it and the config does not declare it; left as it is",
			});
		}
	}
	return actions;
}
