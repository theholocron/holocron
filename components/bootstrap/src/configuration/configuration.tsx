import * as React from "react";

import type { WithChildren } from "../type";
import { normalizeConfiguration } from "./configuration.utils";

/** What an application declares about itself. */
export interface ApplicationConf {
	/** A short description of the application. */
	description?: string;
	/** The application's unique id; also the slug when no `slug` is given. */
	id: string;
	/** The application's name; the title is derived from it when no `title` is given. */
	name: string;
	/** A URL-safe name, kebab-cased by the provider. Defaults to `id`. */
	slug?: string;
	/** A display title. Defaults to `name` in title case. */
	title?: string;
	/** The application's version. */
	version?: string;
}

/** The application configuration a {@link Provider} shares. */
export interface IConfiguration {
	/** The application the configuration describes. */
	application: ApplicationConf;
}

const Context = React.createContext<IConfiguration | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Configuration";

/** Props for the configuration {@link Provider}. */
export interface ConfigurationProps extends WithChildren {
	/** The application configuration to share. */
	conf: IConfiguration;
}

/**
 * Shares the application configuration with every descendant, with `slug` (kebab-cased) and `title` filled in
 * when the configuration leaves them out. Read it with {@link useConfiguration}.
 *
 * Accessibility: it renders only its children and adds no markup, so it changes nothing for assistive technology.
 *
 * @example
 * ```tsx
 * <Configuration.Provider conf={{ application: { id: "my-app", name: "my app" } }}>
 *   <App />
 * </Configuration.Provider>
 * ```
 */
export function Provider(props: ConfigurationProps) {
	const { children, conf } = props;

	const value = React.useMemo(() => normalizeConfiguration(conf), [conf]);

	return <Context value={value}>{children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/Configuration";

/**
 * Reads the application configuration.
 *
 * @returns The configuration the nearest `Configuration.Provider` shares.
 * @throws When called outside a `Configuration.Provider`.
 */
export function useConfiguration(): IConfiguration {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error(`useConfiguration must be used within Configuration.Provider!`);
	}

	return context;
}
