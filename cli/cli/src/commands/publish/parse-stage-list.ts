import type { PendingStage } from "./publish.type.js";

/**
 * The stages `npm stage list` prints, one block of `key: value` lines each (`id`, `package name`, `version`, `status`,
 * ...). A block with no id, name or version is dropped, so unfamiliar output reads as no pending stages.
 */
export function parseStageList(output: string): PendingStage[] {
	const stages: PendingStage[] = [];
	let current: Partial<PendingStage> | undefined;
	const flush = () => {
		if (current?.id && current.name && current.version) {
			stages.push({ id: current.id, name: current.name, version: current.version, status: current.status ?? "" });
		}
	};
	for (const raw of output.split("\n")) {
		const line = raw.trim();
		const colon = line.indexOf(":");
		if (colon < 0) continue;
		const key = line.slice(0, colon).trim().toLowerCase();
		const value = line.slice(colon + 1).trim();
		if (key === "id") {
			flush();
			current = { id: value };
		} else if (current && key === "package name") current.name = value;
		else if (current && key === "version") current.version = value;
		else if (current && key === "status") current.status = value;
	}
	flush();
	return stages;
}
