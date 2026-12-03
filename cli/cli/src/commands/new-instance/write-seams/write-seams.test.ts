import { describe, expect, it, vi } from "vitest";

import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import { createWriteSeams } from "./write-seams.js";
import type { InstanceSeamContext } from "./write-seams.type.js";

const calls = vi.hoisted(() => ({
	ensureProject: vi.fn(async () => [] as never),
	createApp: vi.fn(async () => ({ status: "ok" }) as never),
	handOff: vi.fn(async () => ({ status: "ok" }) as never),
	sync: vi.fn(async () => ({ status: "ok" }) as never),
	deploy: vi.fn(async () => ({ status: "ok" }) as never),
	confirm: vi.fn(async () => true),
}));

vi.mock("../ensure-project-seam/ensure-project-seam.js", () => ({ ensureProjectSeam: calls.ensureProject }));
vi.mock("../create-app-seam/create-app-seam.js", () => ({ createAppSeam: calls.createApp }));
vi.mock("../hand-off-seam/hand-off-seam.js", () => ({ handOffSeam: calls.handOff }));
vi.mock("../sync-seam/sync-seam.js", () => ({ syncSeam: calls.sync }));
vi.mock("../deploy-seam/deploy-seam.js", () => ({ deploySeam: calls.deploy }));
vi.mock("../confirm-seam/confirm-seam.js", () => ({ confirmSeam: calls.confirm }));

const CONTEXT: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: vi.fn() };
const SETUP = { app: "sentinel" } as InstanceSetup;

describe("createWriteSeams", () => {
	it("gives every seam the context it was made with", async () => {
		const seams = createWriteSeams(CONTEXT);
		const collect = vi.fn();
		await seams.ensureProject(SETUP, true);
		await seams.createApp(SETUP, collect);
		await seams.handOff([{ name: "A", value: "" }], "o/r - preview");
		await seams.sync(SETUP);
		await seams.deploy(SETUP);
		await seams.confirm(["write A"]);
		expect(calls.ensureProject).toHaveBeenCalledWith(CONTEXT, SETUP, true);
		expect(calls.createApp).toHaveBeenCalledWith(CONTEXT, SETUP, collect);
		expect(calls.handOff).toHaveBeenCalledWith(CONTEXT, [{ name: "A", value: "" }], "o/r - preview");
		expect(calls.sync).toHaveBeenCalledWith(CONTEXT, SETUP);
		expect(calls.deploy).toHaveBeenCalledWith(CONTEXT, SETUP);
		expect(calls.confirm).toHaveBeenCalledWith(CONTEXT, ["write A"]);
	});

	it("makes up a value only for a name the CLI generates, and refuses any other", () => {
		const seams = createWriteSeams(CONTEXT);
		expect(seams.generate("CRON_SECRET")).toMatch(/^[0-9a-f]{64}$/);
		expect(() => seams.generate("VERCEL_TOKEN")).toThrow(/does not generate|not a secret the CLI generates/);
	});
});
