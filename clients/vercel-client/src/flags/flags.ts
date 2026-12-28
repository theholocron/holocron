import type { RestClient } from "../utils.js";

/** The value type of a flag. */
export type VercelFlagKind = "boolean" | "string" | "number" | "json";

/** One value a flag can serve. */
export interface VercelFlagVariant {
	/** The variant's id, which an environment's outcome names. */
	id: string;
	/** The value the app receives; `null` is allowed by the API. */
	value: unknown;
	/** A short name for the dashboard. */
	label?: string;
	/** What the variant is for. */
	description?: string;
}

/**
 * What an environment serves: the fixed variant (`type: "variant"`), or a split or a rollout, which carry more
 * fields and are passed through untouched.
 */
export interface VercelFlagOutcome {
	/** `"variant"` for one fixed variant; `"split"` and `"rollout"` for the others. */
	type: string;
	/** The fixed variant's id. */
	variantId?: string;
	/** Every other field of a split or a rollout, kept as the API returned it. */
	[field: string]: unknown;
}

/** One environment of a flag (`production`, `preview` or `development`). */
export interface VercelFlagEnvironment {
	/** Whether targeting is on; off, the `pausedOutcome` is served. */
	active: boolean;
	/** What is served when no rule matches. This is the environment's "current value". */
	fallthrough: VercelFlagOutcome;
	/** What is served while the environment is off. */
	pausedOutcome: VercelFlagOutcome;
	/** The targeting rules, kept as the API returned them. */
	rules: unknown[];
	/** The environment's revision. */
	revision?: number;
	/** Every other field (`reuse`, `targets`), kept as returned. */
	[field: string]: unknown;
}

/** A flag as the API returns it. */
export interface VercelFlag {
	/** The flag's id. */
	id: string;
	/** The flag's key, unique in the project. */
	slug: string;
	/** The value type. */
	kind: VercelFlagKind;
	/** `active`, or `archived` (the flag no longer counts as live). */
	state: "active" | "archived";
	/** What the flag is for. */
	description?: string;
	/** The values the flag can serve. */
	variants: VercelFlagVariant[];
	/** The configuration of each environment, by name. */
	environments: Record<string, VercelFlagEnvironment>;
	/** The flag's revision. */
	revision: number;
}

/** The environments every Vercel flag has. */
export const VERCEL_FLAG_ENVIRONMENTS = ["production", "preview", "development"] as const;

/** Input for `flags.create()`: the flag with the variant each environment starts on. */
export interface VercelCreateFlagInput {
	/** The key. */
	slug: string;
	/** The value type. */
	kind: VercelFlagKind;
	/** The allowed values. */
	variants: VercelFlagVariant[];
	/** What the flag is for. */
	description?: string;
	/** The id of the variant each environment serves to start with. */
	initial: Record<(typeof VERCEL_FLAG_ENVIRONMENTS)[number], string>;
}

/**
 * Input for `flags.update()`. It has no `environments`: a definition change must never carry an environment's value,
 * so the type has no field that could.
 */
export interface VercelUpdateFlagInput {
	/** The new description. */
	description?: string;
	/** The full list of variants after the change. */
	variants?: VercelFlagVariant[];
}

interface FlagListResponse {
	pagination?: { next?: string | null };
	data: Array<VercelFlag & { typeName?: string }>;
}

const path = (project: string, slug?: string) =>
	`/v1/projects/${encodeURIComponent(project)}/feature-flags/flags${slug === undefined ? "" : `/${encodeURIComponent(slug)}`}`;

/** The Vercel Flags calls of a client: list, get, create, update and set one environment's default outcome. */
export function flags(rest: RestClient) {
	return {
		/** Every flag of the project in `state` (default `active`), following the pages. Marketplace items are left out. */
		list: async (project: string, state: "active" | "archived" = "active"): Promise<VercelFlag[]> => {
			const found: VercelFlag[] = [];
			let cursor: string | undefined;
			do {
				const page = await rest.request<FlagListResponse>(
					`/v2/projects/${encodeURIComponent(project)}/feature-flags/flags`,
					{ query: { state, limit: "100", ...(cursor ? { cursor } : {}) } }
				);
				found.push(...page.data.filter((f) => f.typeName === undefined || f.typeName === "flag"));
				cursor = page.pagination?.next ?? undefined;
			} while (cursor);
			return found;
		},

		/** One flag by key. */
		get: (project: string, slug: string): Promise<VercelFlag> => rest.request<VercelFlag>(path(project, slug)),

		/**
		 * Makes a flag. Each environment is active and serves the variant `initial` names, with no rules; the paused
		 * outcome is that same variant. Sends `PUT`, which the API documents for creation.
		 */
		create: (project: string, input: VercelCreateFlagInput): Promise<VercelFlag> => {
			const environment = (variantId: string) => ({
				active: true,
				pausedOutcome: { type: "variant", variantId },
				rules: [],
				fallthrough: { type: "variant", variantId },
			});
			return rest.request<VercelFlag>(path(project), {
				method: "PUT",
				body: {
					slug: input.slug,
					kind: input.kind,
					variants: input.variants,
					...(input.description === undefined ? {} : { description: input.description }),
					environments: {
						production: environment(input.initial.production),
						preview: environment(input.initial.preview),
						development: environment(input.initial.development),
					},
				},
			});
		},

		/** Changes the description and the variants only; the body never has `environments`. */
		update: (project: string, slug: string, input: VercelUpdateFlagInput): Promise<VercelFlag> =>
			rest.request<VercelFlag>(path(project, slug), {
				method: "PATCH",
				body: {
					...(input.description === undefined ? {} : { description: input.description }),
					...(input.variants === undefined ? {} : { variants: input.variants }),
				},
			}),

		/**
		 * Makes one environment serve one variant: reads the flag, keeps the environment's other settings (active, rules,
		 * paused outcome) and replaces only the fallthrough, sending that environment alone with the revision it read, so
		 * an edit made in the dashboard in between is refused (`409`) rather than overwritten.
		 */
		setFallthrough: async (
			project: string,
			slug: string,
			environment: string,
			variantId: string
		): Promise<VercelFlag> => {
			const flag = await rest.request<VercelFlag>(path(project, slug));
			const current = flag.environments[environment];
			if (!current) throw new Error(`flag ${slug} has no ${environment} environment`);
			return rest.request<VercelFlag>(path(project, slug), {
				method: "PATCH",
				body: {
					environments: {
						[environment]: { ...current, fallthrough: { type: "variant", variantId } },
					},
				},
			});
		},
	};
}
