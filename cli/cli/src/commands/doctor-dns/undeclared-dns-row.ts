import type { CheckRow } from "@theholocron/kyber/ui";

import type { DnsRecord } from "../../plugin/index.js";

/** A record's name without its case or final dot. */
const bare = (name: string): string => name.toLowerCase().replace(/\.$/, "");

/**
 * The information row for the records a zone holds that nothing declares: not a record the config makes `setup`
 * write, one `.holocron/dns-records.json` lists, a deployment domain's, or one `doctor.manualDnsRecords` names
 * (`"<TYPE> <name>"` for one type, a bare name for every record of that name). It is a skip, so it never fails
 * the run, and there is no row when nothing is left over.
 *
 * @param zone - The zone the records were read from.
 * @param have - Every record the provider lists for the zone.
 * @param declared - Whether a record is one the config accounts for.
 * @param manual - `doctor.manualDnsRecords`.
 */
export function undeclaredDnsRow(
	zone: string,
	have: readonly Pick<DnsRecord, "type" | "name" | "content">[],
	declared: (record: Pick<DnsRecord, "type" | "name" | "content">) => boolean,
	manual: readonly string[]
): CheckRow[] {
	const allowed = new Set(manual.map((entry) => entry.trim().toLowerCase().replace(/\.$/, "")));
	const left = have.filter(
		(r) => !declared(r) && !allowed.has(bare(r.name)) && !allowed.has(`${r.type.toLowerCase()} ${bare(r.name)}`)
	);
	if (left.length === 0) return [];
	return [
		{
			id: `dns-undeclared-${zone}`,
			title: `${zone} records nothing declares`,
			status: "skip",
			detail: `${left.length} not declared: ${left.map((r) => `${r.type} ${r.name}`).join(", ")}`,
			problems: [],
		},
	];
}
