import next from "@next/eslint-plugin-next";
import type { Linter } from "eslint";

/** ESLint rules for a Next.js app: the plugin's recommended and Core Web Vitals sets, and the generated `next-env.d.ts` left out. */
export function nextConfig(): Linter.FlatConfig[] {
	return [
		{
			name: "@theholocron/next-ignores",
			// Next generates this file with a triple-slash reference, which the TypeScript rules flag
			ignores: ["**/next-env.d.ts"],
		},
		{
			name: "@theholocron/next",
			plugins: {
				"@next/next": next,
			},
			rules: {
				...next.configs.recommended.rules,
				...next.configs["core-web-vitals"].rules,
			},
		},
	];
}

export { nextConfig as next };
