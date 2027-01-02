import { describe, expect, it, vi } from "vitest";

import { displayCommand, lineSplitter, releaseScriptEnvironment, systemRunner } from "./shell.js";

describe("lineSplitter", () => {
	it("hands over whole lines and keeps a partial one until it is finished", () => {
		const lines: string[] = [];
		const split = lineSplitter((line) => lines.push(line));
		split.push("one\ntw");
		expect(lines).toEqual(["one"]);
		split.push("o\r\nthree");
		expect(lines).toEqual(["one", "two"]);
		split.end();
		expect(lines).toEqual(["one", "two", "three"]);
	});

	it("says nothing at the end when the last line was complete", () => {
		const lines: string[] = [];
		const split = lineSplitter((line) => lines.push(line));
		split.push("only\n");
		split.end();
		expect(lines).toEqual(["only"]);
	});
});

describe("displayCommand", () => {
	it("leaves plain words alone and quotes the rest", () => {
		expect(displayCommand("xcodebuild", ["build", "-project", "Example.xcodeproj"])).toBe(
			"xcodebuild build -project Example.xcodeproj"
		);
		expect(displayCommand("xcodebuild", ["-destination", "platform=iOS Simulator,name=iPhone 17"])).toBe(
			"xcodebuild -destination 'platform=iOS Simulator,name=iPhone 17'"
		);
		expect(displayCommand("echo", ["it's", "$HOME"])).toBe("echo 'it'\\''s' '$HOME'");
	});
});

describe("systemRunner", () => {
	const node = process.execPath;

	it("streams each line of standard output and standard error as it arrives", async () => {
		const lines: string[] = [];
		const result = await systemRunner.stream(node, ["-e", "console.log('out'); console.error('err')"], {
			onOutput: (line) => lines.push(line),
		});
		expect(result.code).toBe(0);
		expect([...lines].sort()).toEqual(["err", "out"]);
	});

	it("captures what the process wrote and its exit code", async () => {
		const result = await systemRunner.capture(node, [
			"-e",
			"console.log('a'); console.error('b'); process.exit(3)",
		]);
		expect(result).toMatchObject({ code: 3, stdout: "a\n", stderr: "b\n" });
	});

	it("runs in the folder it is given and passes every argument as one word, with no shell", async () => {
		const result = await systemRunner.capture(
			node,
			["-e", "console.log(process.argv[1], process.cwd())", "a b;$HOME"],
			{
				cwd: process.cwd(),
			}
		);
		expect(result.stdout).toBe(`a b;$HOME ${process.cwd()}\n`);
	});

	it("uses an explicit child environment without inheriting other variables", async () => {
		const source: Record<string, string> = {
			PATH: "/safe",
			CI: "true",
			HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY: "do-not-pass",
		};
		const env = releaseScriptEnvironment({ get: (name: string) => source[name] });
		expect(env).toEqual({ PATH: "/safe", CI: "true" });
		const result = await systemRunner.capture(node, ["-e", "console.log(JSON.stringify(process.env))"], { env });
		expect(JSON.parse(result.stdout)).toEqual(env);
	});

	it("stops a timed hook and descendants holding its output pipes", async () => {
		const result = await systemRunner.capture(
			node,
			[
				"-e",
				"const { spawn } = require('node:child_process'); spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' }); console.log('started');",
			],
			{ timeoutMs: 1000 }
		);
		expect(result).toMatchObject({ code: undefined, timedOut: true, stdout: "started\n" });
	});

	it("clears the timeout for completed or missing programs", async () => {
		expect(await systemRunner.stream(node, ["-e", ""], { timeoutMs: 1000 })).toMatchObject({ code: 0 });
		expect(await systemRunner.stream("holocron-no-such-program", [], { timeoutMs: 1000 })).toMatchObject({
			code: undefined,
			spawnError: expect.stringContaining("ENOENT"),
		});
	});

	it("falls back to stopping the child if the process group is unavailable", async () => {
		const kill = vi.spyOn(process, "kill").mockImplementationOnce(() => {
			throw new Error("ESRCH");
		});
		try {
			expect(
				await systemRunner.stream(node, ["-e", "setInterval(() => {}, 1000)"], { timeoutMs: 100 })
			).toMatchObject({ code: undefined, timedOut: true });
		} finally {
			kill.mockRestore();
		}
	});

	it("reports a program that is not installed instead of throwing", async () => {
		const result = await systemRunner.stream("holocron-no-such-program", []);
		expect(result.code).toBeUndefined();
		expect(result.spawnError).toMatch(/ENOENT/);
	});

	it("reports a process that a signal ended as having no exit code", async () => {
		const result = await systemRunner.stream(node, ["-e", "process.kill(process.pid, 'SIGKILL')"]);
		expect(result.code).toBeUndefined();
		expect(result.spawnError).toBeUndefined();
	});
});
