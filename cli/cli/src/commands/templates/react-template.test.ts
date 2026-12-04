import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

describeTemplate("react", {
	required: ["package.json", "pnpm-workspace.yaml", "tsconfig.json", "src", "app", "public", "index.html", "docs"],
});
