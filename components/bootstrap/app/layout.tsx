import type { Metadata } from "next";
import * as React from "react";

import MSW from "./msw";
import { Providers } from "./providers";

/*
if (process.env.NEXT_RUNTIME === "nodejs") {
	const { server } = require("./msw/node");
	server.listen();
}
*/

export const metadata: Metadata = {
	title: "Next.js App Router + React Server Components Demo",
	description: "Demo of React Server Components in Next.js.",
	openGraph: {
		title: "Next.js App Router + React Server Components Demo",
		description: "Demo of React Server Components in Next.js.",
		images: ["https://next-rsc-notes.vercel.app/og.png"],
	},
	robots: {
		index: true,
		follow: true,
	},
};

/** Props for a layout: the page to render. */
export type WithChildren = Readonly<{
	children: React.ReactNode;
}>;

/**
 * The root layout of the demo application: the `html` and `body` elements, the mock service worker and the
 * Tamagui theme.
 */
export default function RootLayout(props: WithChildren) {
	return (
		<html lang="en">
			<body style={{ overflow: "hidden" }}>
				<MSW.Provider>
					<Providers>{props.children}</Providers>
				</MSW.Provider>
			</body>
		</html>
	);
}
