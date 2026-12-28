import { errorMessage } from "@theholocron/misc-utils";

import { type DnsRecordsIo, entryKey, normalValue, readDnsRecords } from "../../../dns-records/index.js";
import type { PluginLoader } from "../../../plugin/index.js";
import { describeProviderError } from "../describe-provider-error/index.js";
import type { SetupStepResult } from "../run-step/index.js";

/**
 * `holocron setup`'s step for the records `holocron new domain` keeps in `.holocron/dns-records.json` (spec
 * `tech-new-domain-command`). Each is made through the `dns` provider, DNS-only unless the entry says `proxied`; a
 * record that is already right is left as it is. A TXT value (and any value a name holds more than once in the list)
 * is added next to what the name holds, never written over it (#3480); a provider that cannot add makes a TXT value
 * only on a name that holds none, and fails when the name holds another one. With no `dns` provider each is a failing
 * `todo` row that says what to make. `--dry-run` writes nothing. Never deletes. No list, no steps; a list that cannot
 * be read is one failing row.
 */
export async function dnsRecordsStep(
	loader: PluginLoader,
	repoRoot: string,
	dryRun: boolean,
	io?: DnsRecordsIo
): Promise<SetupStepResult[]> {
	let list;
	try {
		list = await readDnsRecords(repoRoot, io);
	} catch (err) {
		return [{ capability: "dns", step: "read dns-records.json", status: "fail", message: errorMessage(err) }];
	}
	const steps: SetupStepResult[] = [];
	for (const e of list) {
		const step = `dns ${e.type} ${e.name}`;
		if (dryRun) {
			steps.push({ capability: "dns", step, status: "dry-run", message: "would make the record" });
		} else if (!loader.has("dns")) {
			steps.push({
				capability: "dns",
				step,
				status: "fail",
				message: `todo: no \`dns\` provider is configured; make ${e.type} ${e.name} -> ${e.value}`,
			});
		} else {
			try {
				const dns = loader.get("dns");
				const record = { type: e.type, name: e.name, content: e.value, proxied: e.proxied ?? false };
				// A TXT value is added next to what the name holds, and so are several entries under one type and name
				// (#3480): an upsert updates the first record of that type and name, whatever it holds, so it would
				// overwrite a value the list does not name (another project's `_vercel` proof) or an entry before it.
				const shared = list.some((o) => o !== e && entryKey(o) === entryKey(e));
				if (dns.addRecord && (e.type === "TXT" || shared)) {
					await dns.addRecord(e.name, record);
				} else if (shared) {
					throw new Error(
						`the ${dns.providerName} dns provider cannot hold several ${e.type} values at one name`
					);
				} else if (e.type === "TXT") {
					// No `addRecord`: an upsert is safe only when it cannot overwrite a TXT value, so when the name holds none.
					// When it already holds this value there is nothing to make (an upsert could update another value).
					const held = (await dns.listRecords(e.name)).filter(
						(r) => r.type === "TXT" && entryKey({ type: "TXT", name: r.name }) === entryKey(e)
					);
					if (held.length === 0) {
						await dns.upsertRecord(e.name, record);
					} else if (!held.some((r) => normalValue(r.content) === normalValue(e.value))) {
						throw new Error(
							`${e.name} already holds a TXT value that is not in the list, and the ${dns.providerName} dns provider cannot add next to it (an upsert would overwrite it); add ${e.value} in the zone yourself`
						);
					}
				} else {
					await dns.upsertRecord(e.name, record);
				}
				steps.push({
					capability: "dns",
					step,
					status: "ok",
					message: `made${e.proxied ? "" : " (DNS only)"}${e.note ? `: ${e.note}` : ""}`,
				});
			} catch (err) {
				steps.push({ capability: "dns", step, status: "fail", message: describeProviderError(err) });
			}
		}
	}
	return steps;
}
