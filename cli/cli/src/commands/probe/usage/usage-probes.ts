import type { PluginProbes, ReadUsage } from "../../../plugin/index.js";
import { parseUsageArgs } from "./parse-usage-args.js";
import { renderUsage } from "./render-usage.js";
import { summarizeUsage } from "./summarize-usage.js";

/** The group of probes that say what a provider costs. */
export const USAGE_PROVIDER = "usage";

/**
 * One flag per provider: `holocron probe usage --vercel` is `holocron probe usage vercel`. A provider is added here and
 * in its plugin (a `usage` next to `probes`); the command's shape does not change.
 */
export const USAGE_FLAGS = ["vercel"] as const;

/**
 * `usage <provider>`: what the provider costs, by service and by day, read through the provider plugin's `usage`.
 * Read-only. `--since <date|Nd>` sets the start (default 30 days ago) and `--json` prints one JSON document.
 */
export function usageProbes(
	readers: () => ReadonlyMap<string, ReadUsage>,
	print: (text: string) => void = (text) => console.log(text),
	now: () => Date = () => new Date()
): PluginProbes {
	const probes: PluginProbes = {};
	for (const provider of USAGE_FLAGS) {
		probes[provider] = {
			summary: `What ${provider} costs, by service and by day: \`probe usage --${provider} [--since <date|Nd>] [--json]\`.`,
			writes: false,
			async run(ctx) {
				const read = readers().get(provider);
				if (!read) {
					ctx.say({
						status: "fail",
						label: provider,
						detail: `no \`${provider}\` plugin that reports usage is configured here`,
					});
					return;
				}
				const args = parseUsageArgs(ctx.args ?? [], now());
				const data = await read(args.range);
				const summary = summarizeUsage(data);
				if (args.json) {
					print(JSON.stringify({ provider, currency: data.currency, ...args.range, ...summary }, null, 2));
					return;
				}
				if (data.charges.length === 0) {
					ctx.say({ status: "info", label: provider, detail: "no charges in this period" });
					return;
				}
				for (const line of renderUsage(provider, data.currency, summary)) print(line);
				ctx.say({ status: "ok", label: provider, detail: `${data.charges.length} charges, printed above` });
			},
		};
	}
	return probes;
}
