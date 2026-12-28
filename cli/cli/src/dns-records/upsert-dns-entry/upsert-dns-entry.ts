import type { DnsListEntry } from "../dns-records.type.js";

/** An entry's identity: its type and its name, without case or a final dot. */
export const entryKey = (e: Pick<DnsListEntry, "type" | "name">): string =>
	`${e.type} ${e.name.toLowerCase().replace(/\.$/, "")}`;

/** A value without case, a final dot or the quotes around a TXT value. */
export const normalValue = (v: string): string =>
	v
		.trim()
		.replace(/^"(.*)"$/s, "$1")
		.replace(/\.$/, "")
		.toLowerCase();

/** An entry's identity when a name holds several values: type, name and value. */
export const entryValueKey = (e: Pick<DnsListEntry, "type" | "name" | "value">): string =>
	`${entryKey(e)} ${normalValue(e.value)}`;

/**
 * The list with `entry` in it: a new entry goes last, one with the same type and name takes its place (order kept)
 * and is returned as `replaced`. With `add` the identity is type, name and value, so a second value under one name is
 * a new entry and only the same value is replaced. The list given is not changed.
 */
export function upsertDnsEntry(
	list: readonly DnsListEntry[],
	entry: DnsListEntry,
	options: { add?: boolean } = {}
): { list: DnsListEntry[]; replaced: DnsListEntry | undefined } {
	const key = options.add ? entryValueKey : entryKey;
	const at = list.findIndex((e) => key(e) === key(entry));
	if (at === -1) return { list: [...list, entry], replaced: undefined };
	return { list: list.map((e, i) => (i === at ? entry : e)), replaced: list[at] };
}
