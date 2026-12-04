import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

// A command-line tool: `bin` entry and the `.env.example` of its variable namespace on top of the node shape.
describeTemplate("cli", {
	required: ["package.json", "pnpm-workspace.yaml", "tsconfig.json", "src", "docs", ".env.example", "src/cli.ts"],
});
