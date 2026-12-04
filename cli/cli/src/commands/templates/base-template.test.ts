import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

// No `package.json` (the repo ships no code), so the config is JSON and nothing is installed.
describeTemplate("base", {
	config: "json",
	packageJson: false,
	required: [".gitignore", ".gitattributes", "LICENSE", ".releaserc.json"],
});
