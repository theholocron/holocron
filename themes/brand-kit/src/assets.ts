/** A version key of the registry: `v0`, `v1`, and so on. */
export type AssetVersion = `v${number}`;

/** A group of assets: a file path relative to the assets root, or a nested group. */
export type AssetGroup = { readonly [name: string]: string | AssetGroup };

/** The registry: asset groups under version keys, so a brand refresh adds `v1` and leaves `v0` intact. */
export type AssetRegistry = { readonly [version in AssetVersion]?: AssetGroup };

const VERSION = /^v\d+$/;

function validate(group: AssetGroup, where: string): void {
	for (const [name, value] of Object.entries(group)) {
		const at = `${where}.${name}`;
		if (typeof value !== "string") {
			validate(value, at);
		} else if (
			value === "" ||
			value.startsWith("/") ||
			/^[a-z][a-z0-9+.-]*:/i.test(value) ||
			value.split("/").includes("..")
		) {
			throw new Error(`Invalid asset path at ${at}: "${value}" must be a relative path inside the assets root.`);
		}
	}
}

/**
 * Builds a typed asset registry. The paths are kept as literal types, so `assets.v0.logo.svg` has the type of its
 * path. Each top-level key must be a version (`v0`, `v1`, ...) and each path must be relative to the assets root
 * (not absolute, not a URL, no `..`); otherwise it throws. The result is frozen.
 */
export function defineAssets<const T extends AssetRegistry>(registry: T): T {
	for (const [version, group] of Object.entries(registry)) {
		if (!VERSION.test(version)) {
			throw new Error(`Invalid asset version "${version}": top-level keys must look like v0, v1, ...`);
		}
		validate(group as AssetGroup, version);
	}
	return deepFreeze(registry);
}

function deepFreeze<T extends object>(value: T): T {
	for (const child of Object.values(value)) {
		if (typeof child === "object" && child !== null) deepFreeze(child);
	}
	return Object.freeze(value);
}

function trimSlashes(value: string, end: "start" | "end"): string {
	let from = 0;
	let to = value.length;
	if (end === "start") while (from < to && value[from] === "/") from++;
	else while (to > from && value[to - 1] === "/") to--;
	return value.slice(from, to);
}

/** Joins a base URL (or directory) and a registry path with exactly one slash between them. */
export function resolveAsset(base: string, path: string): string {
	return `${trimSlashes(base, "end")}/${trimSlashes(path, "start")}`;
}
