import { type TSessionStorage } from "@theholocron/storage-utils";
import * as React from "react";

import { type ApplicationConf } from "../configuration/index";
import type { WithChildren } from "../type";
import { useSessionStore } from "./use-session-store";

const Context = React.createContext<TSessionStorage | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Storage";

/** Props for the storage {@link Provider}. */
export interface StorageProps extends WithChildren {
	/** The application the store belongs to: its `id` names the store, its `name` and `version` are recorded in it. */
	conf: ApplicationConf;
}

/**
 * Creates a session store for the application and shares it. The store records `application.name` and
 * `build.version` (`0.0.0` when the configuration has no version). Read it with {@link useStorage}.
 *
 * Accessibility: it renders only its children and adds no markup, so it changes nothing for assistive technology.
 *
 * @example
 * ```tsx
 * <Storage.Provider conf={{ id: "my-app", name: "My App" }}>
 *   <App />
 * </Storage.Provider>
 * ```
 */
export function Provider(props: StorageProps) {
	const { children, conf } = props;

	const value = useSessionStore(conf);

	return <Context value={value}>{children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/Storage";

/**
 * Reads the application's session store.
 *
 * @returns The store the nearest `Storage.Provider` shares.
 * @throws When called outside a `Storage.Provider`.
 */
export function useStorage(): TSessionStorage {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error("useStorage must be used within Storage.Provider!");
	}

	return context;
}
