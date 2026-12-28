/**
 * `flags` capability for Vercel Flags (spec `tech-feature-flags`).
 *
 * Vercel has three environments (`production`, `preview`, `development`), and a flag's current value in one is the
 * variant its `fallthrough` names (its `pausedOutcome` while the environment is off). The three methods that define a
 * flag never send an `environments` field except `createFlag`, which sends the starting variants; only `setValue`
 * writes to an existing environment, and it sends that one environment with the revision it read.
 */

import type { Flags, FlagValue, NewFlag, ProviderFlag } from "@theholocron/cli";
import {
	VERCEL_FLAG_ENVIRONMENTS,
	type VercelFlag,
	type VercelFlagOutcome,
	type VercelFlagVariant,
} from "@theholocron/vercel-client";

import type { VercelClient } from "../rest.js";

export interface VercelFlagsOptions {
	/** The Vercel project that holds each app's flags, by app name. An app not listed uses its own name. */
	projects?: Record<string, string>;
}

/** `text` without the dashes at either end; a scan, not a pattern, so no input can make it slow. */
function trimDashes(text: string): string {
	let start = 0;
	let end = text.length;
	while (start < end && text[start] === "-") start++;
	while (end > start && text[end - 1] === "-") end--;
	return text.slice(start, end);
}

/** An id for a variant: its value for a string or number, `true`/`false`, else `json-<n>`, made unique among `taken`. */
function variantId(value: FlagValue, index: number, taken: ReadonlySet<string>): string {
	const base =
		typeof value === "object" && value !== null
			? `json-${index}`
			: trimDashes(
					String(value)
						.toLowerCase()
						.replace(/[^a-z0-9]+/g, "-")
				) || `value-${index}`;
	let id = base;
	for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
	return id;
}

const sameValue = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The `flags` capability for Vercel: flags are read and made through Vercel Flags, one Vercel project per app. */
export class VercelFlags implements Flags {
	readonly key = "flags" as const;
	readonly providerName = "vercel";

	constructor(
		private readonly client: () => VercelClient,
		private readonly options: VercelFlagsOptions = {}
	) {}

	environments(): readonly string[] {
		return VERCEL_FLAG_ENVIRONMENTS;
	}

	private project(app: string): string {
		return this.options.projects?.[app] ?? app;
	}

	private toProviderFlag(flag: VercelFlag): ProviderFlag {
		const served = (outcome: VercelFlagOutcome): FlagValue | undefined => {
			if (outcome.type !== "variant") return undefined;
			return flag.variants.find((v) => v.id === outcome.variantId)?.value as FlagValue | undefined;
		};
		const current: Record<string, FlagValue> = {};
		for (const [environment, config] of Object.entries(flag.environments)) {
			const value = served(config.active ? config.fallthrough : config.pausedOutcome);
			if (value !== undefined) current[environment] = value;
		}
		return {
			key: flag.slug,
			type: flag.kind,
			values: flag.variants.map((v) => v.value as FlagValue),
			description: flag.description ?? "",
			current,
			archived: flag.state === "archived",
		};
	}

	async listFlags(app: string): Promise<ProviderFlag[]> {
		const client = this.client();
		const project = this.project(app);
		const [active, archived] = await Promise.all([
			client.flags.list(project),
			client.flags.list(project, "archived"),
		]);
		return [...active, ...archived].map((f) => this.toProviderFlag(f));
	}

	async createFlag(app: string, flag: NewFlag): Promise<ProviderFlag> {
		const taken = new Set<string>();
		const variants: VercelFlagVariant[] = flag.values.map((value, index) => {
			const id = variantId(value, index, taken);
			taken.add(id);
			return { id, value };
		});
		const idOf = (environment: string): string => {
			const value = flag.initial[environment];
			const found = variants.find((v) => sameValue(v.value, value));
			if (!found)
				throw new Error(`the starting value of ${environment} is not one of ${flag.key}'s allowed values`);
			return found.id;
		};
		const created = await this.client().flags.create(this.project(app), {
			slug: flag.key,
			kind: flag.type,
			variants,
			...(flag.description === undefined ? {} : { description: flag.description }),
			initial: {
				production: idOf("production"),
				preview: idOf("preview"),
				development: idOf("development"),
			},
		});
		return this.toProviderFlag(created);
	}

	async updateDefinition(
		app: string,
		key: string,
		change: { description?: string; values?: readonly FlagValue[] }
	): Promise<ProviderFlag> {
		const client = this.client();
		const project = this.project(app);
		const input: { description?: string; variants?: VercelFlagVariant[] } = {};
		if (change.description !== undefined) input.description = change.description;
		if (change.values !== undefined) {
			const flag = await client.flags.get(project, key);
			const wanted = change.values;
			const kept = flag.variants.filter((v) => wanted.some((w) => sameValue(w, v.value)));
			const dropped = flag.variants.filter((v) => !kept.includes(v));
			// A removed variant that any environment still names (an outcome, a rule, a target) would leave it pointing
			// at nothing, so the change is refused, not made.
			const environments = JSON.stringify(flag.environments);
			const used = dropped.find((v) => environments.includes(JSON.stringify(v.id)));
			if (used)
				throw new Error(
					`the variant ${used.id} of ${key} is still used by an environment; switch it away first`
				);
			const taken = new Set(kept.map((v) => v.id));
			input.variants = wanted.map((value, index) => {
				const existing = kept.find((v) => sameValue(v.value, value));
				if (existing) return existing;
				const id = variantId(value, index, taken);
				taken.add(id);
				return { id, value };
			});
		}
		return this.toProviderFlag(await client.flags.update(project, key, input));
	}

	async setValue(app: string, key: string, environment: string, value: FlagValue): Promise<ProviderFlag> {
		const client = this.client();
		const project = this.project(app);
		const flag = await client.flags.get(project, key);
		const variant = flag.variants.find((v) => sameValue(v.value, value));
		if (!variant) throw new Error(`${JSON.stringify(value)} is not one of ${key}'s allowed values`);
		return this.toProviderFlag(await client.flags.setFallthrough(project, key, environment, variant.id));
	}

	async whoami(app: string): Promise<{ ok: boolean; flags: number }> {
		const found = await this.client().flags.list(this.project(app));
		return { ok: true, flags: found.length };
	}
}
