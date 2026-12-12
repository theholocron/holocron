import type * as React from "react";
import { TamaguiProvider } from "tamagui";

import { config } from "./tamagui.config";

/** The props of {@link Provider}. */
export interface ProviderProps {
	/** What to render inside the provider. */
	children: React.ReactNode;
	/** The theme to use, `"light"` or `"dark"`. Defaults to `"light"`. */
	defaultTheme?: "dark" | "light";
}

/**
 * Wraps a story, a dev app or a test in the shared Tamagui configuration. It is the one place a package's Storybook
 * preview, dev app and unit tests get their provider from.
 */
export function Provider(props: ProviderProps) {
	const { children, defaultTheme = "light" } = props;

	return (
		<TamaguiProvider config={config} defaultTheme={defaultTheme}>
			{children}
		</TamaguiProvider>
	);
}
