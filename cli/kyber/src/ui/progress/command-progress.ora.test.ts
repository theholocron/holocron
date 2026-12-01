import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { startCommandProgress } from "./command-progress.js";

/** A terminal stream that records what is written to it, enough for ora to draw on. */
function terminal() {
	const written: string[] = [];
	const stream = {
		isTTY: true,
		columns: 80,
		rows: 24,
		write(chunk: unknown) {
			written.push(String(chunk));
			return true;
		},
		cursorTo() {
			return true;
		},
		clearLine() {
			return true;
		},
		moveCursor() {
			return true;
		},
	};
	return { stream: stream as unknown as NodeJS.WriteStream, written };
}

let ci: string | undefined;
beforeEach(() => {
	ci = process.env.CI;
	delete process.env.CI;
});
afterEach(() => {
	if (ci !== undefined) process.env.CI = ci;
});

// These use the real ora, which hooks the `write` of the streams it draws on and draws on a timer. The tests with a fake
// spinner cannot show how the two behave together.
describe("startCommandProgress with the real spinner", () => {
	it("draws its label on the stream, and stops without throwing", () => {
		const { stream, written } = terminal();
		const handle = startCommandProgress("doctor secrets…", { enabled: () => true, stream, stdin: {}, delayMs: 0 });
		expect(written.join("")).toContain("doctor secrets…");
		handle.stop();
	});

	it("goes quiet for a prompt and draws again after it", () => {
		const { stream, written } = terminal();
		const modes: boolean[] = [];
		const stdin = {
			setRawMode: (mode: boolean) => {
				modes.push(mode);
			},
		};
		const handle = startCommandProgress("x…", { enabled: () => true, stream, stdin, delayMs: 0 });
		written.length = 0;
		stdin.setRawMode(true);
		const whilePrompting = written.join("");
		written.length = 0;
		stdin.setRawMode(false);
		expect(whilePrompting).not.toContain("x…");
		expect(written.join("")).toContain("x…");
		expect(modes).toEqual([true, false]);
		handle.stop();
	});
});
