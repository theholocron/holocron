import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

describeTemplate("monorepo-nextjs", {
	affected: true,
	required: [
		"package.json",
		"pnpm-workspace.yaml",
		"tsconfig.json",
		"docs",
		"apps/web/package.json",
		"apps/web/next.config.ts",
		"packages/ui/package.json",
	],
	absent: ["turbo.json", ".env", "apps/web/public/react.svg"],
});
