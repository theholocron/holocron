import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

describeTemplate("monorepo-react", {
	affected: true,
	required: [
		"package.json",
		"pnpm-workspace.yaml",
		"tsconfig.json",
		"docs",
		"packages/package-b/package.json",
		"packages/package-b/src/button.tsx",
		"packages/package-b/.storybook/main.ts",
	],
	absent: ["turbo.json"],
});
