import { beforeEach, describe, expect, it, vi } from "vitest";

const confirmMock = vi.hoisted(() => vi.fn());
const selectMock = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", () => ({ confirm: confirmMock, select: selectMock }));

import { askYesNo, pickDevice } from "./native-prompts.js";

beforeEach(() => vi.clearAllMocks());

describe("askYesNo", () => {
	it("asks the question with no as the default, because it is about a real device or folder", async () => {
		confirmMock.mockResolvedValue(true);
		expect(await askYesNo("Install ios on Example iPhone?")).toBe(true);
		expect(confirmMock).toHaveBeenCalledWith({ message: "Install ios on Example iPhone?", default: false });
	});
});

describe("pickDevice", () => {
	it("offers each device by name, kind and version, and returns the one picked", async () => {
		const pro = { id: "1", name: "Example iPad Pro", kind: "ipad", connected: true, osVersion: "26.2" };
		const mini = { id: "2", name: "Example iPad mini", kind: "ipad", connected: true };
		selectMock.mockResolvedValue(mini);
		expect(await pickDevice([pro, mini])).toBe(mini);
		expect(selectMock.mock.calls[0]![0].choices).toEqual([
			{ name: "Example iPad Pro (ipad, 26.2)", value: pro },
			{ name: "Example iPad mini (ipad)", value: mini },
		]);
	});
});
