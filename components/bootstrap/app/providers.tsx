"use client";

import { Provider } from "@theholocron/holocron-adapter-tamagui";
import * as React from "react";

/** The client-side providers of the demo application: the Tamagui theme the page components render under. */
export function Providers(props: { children: React.ReactNode }) {
	return <Provider>{props.children}</Provider>;
}
