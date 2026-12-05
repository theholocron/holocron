import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

describeTemplate("nextjs", {
	required: ["package.json", "pnpm-workspace.yaml", "tsconfig.json", "next.config.ts", "app", "src", "docs"],
	absent: [".env", "yamllint.config.yml", "devmoji.config.cjs", ".editorconfig", ".alexrc.json"],
});
