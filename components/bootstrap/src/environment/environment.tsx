import * as React from "react";

import type { WithChildren } from "../type";
import { resolveEnvironment } from "./environment.utils";

/** The environments the application can run in. */
export type TEnvironment = "development" | "test" | "staging" | "production";

const Context = React.createContext<TEnvironment | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Environment";

/**
 * Shares the environment the application runs in. It is the first valid value of `NEXT_PUBLIC_ENVIRONMENT`,
 * `NODE_ENV` and `ENVIRONMENT` (one of `development`, `test`, `staging`, `production`), or `production`
 * when none is. Read it with {@link useEnvironment}.
 *
 * Accessibility: it renders only its children and adds no markup, so it changes nothing for assistive technology.
 *
 * @example
 * ```tsx
 * <Environment.Provider>
 *   <App />
 * </Environment.Provider>
 * ```
 */
export function Provider(props: WithChildren) {
	const value = React.useMemo(resolveEnvironment, []);

	return <Context value={value}>{props.children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/Environment";

/**
 * Reads the environment the application runs in.
 *
 * @returns The environment the nearest `Environment.Provider` shares.
 * @throws When called outside an `Environment.Provider`.
 */
export function useEnvironment(): TEnvironment {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error(`useEnvironment must be used within Environment.Provider!`);
	}

	return context;
}
