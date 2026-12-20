// holocron-managed Figxit spec: pnpm (setup.sh replaces a file with this line; it never touches one without it).
// Figxit user spec for `pnpm`: Figxit's own pnpm spec, plus `pnpm exec holocron ...` and `pnpm holocron ...` completing
// through the `holocron` spec (gen-holocron-spec.mjs). Installed by .humans/setup.sh as ~/.config/figxit/specs/pnpm.js.
// A user spec replaces the bundled one, so this loads the bundled spec and extends it; when that cannot be found or
// loaded, the import throws and Figxit falls back to its bundled pnpm spec untouched.
import { homedir } from "node:os";
import { join } from "node:path";

const roots = [
	process.env.FIGXIT_SPECS,
	"/Applications/Figxit.app/Contents/Resources/specs",
	join(homedir(), "Applications/Figxit.app/Contents/Resources/specs"),
].filter(Boolean);

let base;
for (const root of roots) {
	try {
		base = (await import(join(root, "pnpm.js"))).default;
		break;
	} catch {
		// try the next location
	}
}
if (!base || typeof base !== "object") throw new Error("Figxit's bundled pnpm spec was not found");

const holocron = { name: "holocron", description: "The Holocron CLI", loadSpec: "holocron" };
const subcommands = [...(base.subcommands ?? [])];
const exec = subcommands.findIndex((s) => [].concat(s.name).includes("exec"));
if (exec >= 0) {
	subcommands[exec] = { ...subcommands[exec], subcommands: [...(subcommands[exec].subcommands ?? []), holocron] };
}
if (!subcommands.some((s) => [].concat(s.name).includes("holocron"))) subcommands.push(holocron);

export default { ...base, subcommands };
