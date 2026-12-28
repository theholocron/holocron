import { vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import type { Flags, ProviderFlag } from "../../plugin/index.js";

type Raw = Parameters<typeof resolveConfig>[0];

export const INITIAL = { production: false, preview: true, development: true };

/** A config with a `flags` provider and one app that declares one boolean flag, and one that declares none. */
export const flagsConfig = (over: Record<string, unknown> = {}): LoadedConfig => ({
	resolved: resolveConfig({
		name: "demo",
		providers: { flags: "vercel" },
		apps: [
			{
				name: "web",
				path: "apps/web",
				flags: [
					{ key: "new-checkout", type: "boolean", description: "The rebuilt checkout", initial: INITIAL },
				],
			},
			{ name: "docs", path: "apps/docs" },
		],
		...over,
	} as Raw),
	filepath: "/repo/holocron.config.ts",
});

export const heldFlag = (over: Partial<ProviderFlag> = {}): ProviderFlag => ({
	key: "new-checkout",
	type: "boolean",
	values: [false, true],
	description: "The rebuilt checkout",
	current: { production: false, preview: true, development: true },
	archived: false,
	...over,
});

type Mocked = Flags & Record<"createFlag" | "updateDefinition" | "setValue" | "listFlags", ReturnType<typeof vi.fn>>;

/** A `flags` provider over the given held flags, with every method a mock. */
export function fakeFlags(held: ProviderFlag[], over: Partial<Record<keyof Flags, unknown>> = {}): Mocked {
	return {
		key: "flags",
		providerName: "vercel",
		environments: () => ["production", "preview", "development"],
		listFlags: vi.fn(async () => held),
		createFlag: vi.fn(async () => heldFlag()),
		updateDefinition: vi.fn(async () => heldFlag()),
		setValue: vi.fn(async () => heldFlag()),
		...over,
	} as unknown as Mocked;
}
