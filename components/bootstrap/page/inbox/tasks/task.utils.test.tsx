import { describe, expect, it } from "vitest";

import { archiveAction, pinAction, pinnedFirst } from "./task.utils";

describe("task utils", () => {
	it("toggles archiving and pinning", () => {
		expect(archiveAction("TASK_INBOX")).toBe("ARCHIVE_TASK");
		expect(archiveAction("TASK_ARCHIVED")).toBe("INBOX_TASK");
		expect(pinAction("TASK_INBOX")).toBe("PIN_TASK");
		expect(pinAction("TASK_PINNED")).toBe("INBOX_TASK");
	});

	it("puts pinned tasks first", () => {
		const ordered = pinnedFirst([
			{ id: "1", state: "TASK_INBOX", title: "a" },
			{ id: "2", state: "TASK_PINNED", title: "b" },
		]);

		expect(ordered.map((task) => task.id)).toEqual(["2", "1"]);
	});
});
