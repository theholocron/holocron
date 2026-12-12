/**
 * @see https://nextjs.org/docs/app/building-your-application/configuring
 * @type {import('next').NextConfig}
 */
import bundleAnalyzer from "@next/bundle-analyzer";

const config = {
	output: "export",
	// The Tamagui adapter is TypeScript source in the workspace.
	transpilePackages: ["@theholocron/holocron-adapter-tamagui", "@theholocron/design-tokens"],
};

const withBundleAnalyzer = bundleAnalyzer({
	enabled: process.env.ANALYZE === "true",
});

export default withBundleAnalyzer(config);
