import { describe, expect, it } from "vitest";

import { completionScript } from "./completion.js";

describe("completionScript", () => {
	it("asks the binary for completions in bash and registers the function", () => {
		const script = completionScript("bash");
		expect(script).toContain("holocron --get-yargs-completions");
		expect(script).toContain("complete -o bashdefault -o default -F _holocron_completions holocron");
		expect(script).not.toContain("mapfile");
	});

	it("registers a compdef in zsh", () => {
		const script = completionScript("zsh");
		expect(script).toMatch(/^#compdef holocron/);
		expect(script).toContain("compdef _holocron_completions holocron");
		expect(script).toContain("--get-yargs-completions");
	});
});
