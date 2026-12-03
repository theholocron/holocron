import { describe, expect, it } from "vitest";

import { previewAction } from "./link-previews.js";

describe("previewAction", () => {
	it.each(["link", "article", "image", "video", "gifv"])(
		"hides a message whose only embed is a %s preview",
		(type) => {
			expect(previewAction({ embeds: [{ type }] })).toBe("hide");
		}
	);

	it("hides a message with several link previews", () => {
		expect(previewAction({ embeds: [{ type: "link" }, { type: "image" }], flags: 0 })).toBe("hide");
	});

	it("leaves a message that already hides its previews", () => {
		expect(previewAction({ embeds: [{ type: "link" }], flags: 4 })).toBe("none");
		expect(previewAction({ embeds: [{ type: "link" }], flags: 4 | 4096 })).toBe("none");
	});

	it("hides a message whose other flags do not include the suppress bit", () => {
		expect(previewAction({ embeds: [{ type: "link" }], flags: 4096 })).toBe("hide");
	});

	it("skips a message with a rich embed, and one with a link and a rich embed", () => {
		expect(previewAction({ embeds: [{ type: "rich" }] })).toBe("skip");
		expect(previewAction({ embeds: [{ type: "link" }, { type: "rich" }] })).toBe("skip");
	});

	it("skips an embed with no type or an unknown one, as Discord treats those as built on purpose", () => {
		expect(previewAction({ embeds: [{}] })).toBe("skip");
		expect(previewAction({ embeds: [{ type: "poll_result" }] })).toBe("skip");
	});

	it("has nothing to do for a message with no embeds", () => {
		expect(previewAction({})).toBe("none");
		expect(previewAction({ embeds: [] })).toBe("none");
	});
});
