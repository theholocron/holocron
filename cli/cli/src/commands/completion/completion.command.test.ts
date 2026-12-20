import { afterEach, describe, expect, it, vi } from "vitest";
import yargs from "yargs";

import { completionCommand } from "./completion.command.js";

const run = async (args: string[]): Promise<string> => {
	const write = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
	try {
		await yargs(args)
			.command(completionCommand as never)
			.parseAsync();
		return write.mock.calls.map((c) => String(c[0])).join("");
	} finally {
		write.mockRestore();
	}
};

describe("completion command", () => {
	afterEach(() => vi.unstubAllEnvs());

	it("prints the script for --shell", async () => {
		expect(await run(["completion", "--shell", "zsh"])).toMatch(/^#compdef holocron/);
		expect(await run(["completion", "--shell", "bash"])).toContain("complete -o bashdefault");
	});

	it("takes the shell from $SHELL when --shell is not given", async () => {
		vi.stubEnv("SHELL", "/bin/zsh");
		expect(await run(["completion"])).toMatch(/^#compdef holocron/);
	});

	it("fails when the shell cannot be told", async () => {
		vi.stubEnv("SHELL", "/usr/bin/fish");
		await expect(run(["completion"])).rejects.toThrow(/--shell/);
	});
});
