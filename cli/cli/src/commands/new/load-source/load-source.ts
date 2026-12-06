import { describeError } from "@theholocron/kyber/ui";

import { resolveConfig } from "../../../config/config/index.js";
import { PluginLoader, type Source } from "../../../plugin/index.js";
import type { LoadSourceInput } from "./load-source.type.js";

/**
 * The `source` capability `new repo` creates the repository through. The command runs in no repository, so there is
 * no config to read the provider from: it is `github`, as the rest of `new repo` already is, loaded with the admin
 * token of this run. A provider that cannot be loaded comes back as a `problem` in words a person can act on.
 */
export async function loadSource(input: LoadSourceInput): Promise<{ source: Source } | { problem: string }> {
	const config = resolveConfig({ name: input.name, org: input.org, providers: { source: "github" } });
	const loader = new PluginLoader(
		config,
		{ repoRoot: input.cwd, repo: `${input.org}/${input.name}`, org: input.org, cliToken: input.token },
		input.importer
	);
	await loader.load();
	if (!loader.has("source")) {
		const why = loader
			.loadFailures()
			.filter((f) => f.key === "source")
			.map((f) => describeError(f.error))
			.join("; ");
		return { problem: `the \`source\` provider (github) is not available: ${why}` };
	}
	return { source: loader.get("source") };
}
