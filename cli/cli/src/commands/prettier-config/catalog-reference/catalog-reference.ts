/**
 * The `catalog:` reference for a package in a `pnpm-workspace.yaml`, or `undefined` when no catalog lists it. The
 * `holocron` catalog wins, then any other named catalog, then the default one (a line-based read: the files `setup`
 * handles are plain, indented maps).
 */
export function catalogReference(workspaceYaml: string, name: string): string | undefined {
	const refs: string[] = [];
	let section = "";
	let named = "";
	for (const line of workspaceYaml.split("\n")) {
		if (/^\s*(#|$)/.test(line)) continue;
		const top = /^([A-Za-z]+):/.exec(line);
		if (top) {
			section = top[1] ?? "";
			named = "";
			continue;
		}
		if (section === "catalogs") {
			const heading = /^ {2}"?([^"\s:]+)"?:\s*$/.exec(line);
			if (heading) {
				named = heading[1] ?? "";
				continue;
			}
		}
		const entry = /^\s+"?([^"\s:]+)"?:\s*\S/.exec(line);
		if (entry?.[1] !== name) continue;
		if (section === "catalog") refs.push("catalog:");
		else if (section === "catalogs" && named !== "") refs.push(`catalog:${named}`);
	}
	return refs.find((r) => r === "catalog:holocron") ?? refs.find((r) => r !== "catalog:") ?? refs[0];
}
