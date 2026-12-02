import { afterEach, describe, expect, it, vi } from "vitest";

import { setLogTap } from "../log-tap/index.js";
import { tapLogger } from "./tap-logger.js";

function fake() {
	const inner = {
		debug: vi.fn(),
		info: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
		child: vi.fn(),
		flush: vi.fn(async () => {}),
	};
	inner.child.mockReturnValue(inner);
	return inner;
}

describe("tapLogger", () => {
	afterEach(() => setLogTap(undefined));

	it("writes what the original writes and copies info, warn and error to the tap", () => {
		const inner = fake();
		const tap = vi.fn();
		setLogTap(tap);
		const log = tapLogger(inner);
		log.info({ n: 1 }, "one");
		log.warn("two");
		log.error("three");
		log.debug("four");
		expect(inner.info).toHaveBeenCalledWith({ n: 1 }, "one");
		expect(inner.warn).toHaveBeenCalledWith("two", undefined);
		expect(inner.error).toHaveBeenCalledWith("three", undefined);
		expect(inner.debug).toHaveBeenCalledWith("four", undefined);
		expect(tap.mock.calls).toEqual([["[info] one (n=1)"], ["[warn] two"], ["[error] three"]]);
	});

	it("copies nothing for a call that has no line, and nothing with no tap", () => {
		const tap = vi.fn();
		const log = tapLogger(fake());
		log.info("no tap set");
		setLogTap(tap);
		log.info({ n: 1 });
		expect(tap).not.toHaveBeenCalled();
	});

	it("wraps children and passes flush through", async () => {
		const inner = fake();
		const tap = vi.fn();
		setLogTap(tap);
		const log = tapLogger(inner);
		log.child({ module: "x" }).info("from a child");
		expect(inner.child).toHaveBeenCalledWith({ module: "x" });
		expect(tap).toHaveBeenCalledWith("[info] from a child");
		await log.flush();
		expect(inner.flush).toHaveBeenCalled();
	});
});
