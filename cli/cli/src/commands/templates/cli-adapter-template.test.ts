import { vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { describeTemplate } from "./template-shape/index.js";

// The cli shape with the adapter pattern: domain interface, adapter, Adapters factory, Io and a fake for the tests.
describeTemplate("cli-adapter", {
	required: [
		"package.json",
		"pnpm-workspace.yaml",
		"tsconfig.json",
		"docs",
		".env.example",
		"src/cli.ts",
		"src/run.ts",
		"src/config.ts",
		"src/output.ts",
		"src/domain/errors.ts",
		"src/domain/registry.ts",
		"src/adapters/http-registry.ts",
		"src/commands/ensure.ts",
		"src/__tests__/fake-registry.ts",
	],
});
