import * as React from "react";

import Configuration, { type IConfiguration } from "../configuration/index";
import Environment from "../environment/index";
import FullStory, { type FullStoryProps } from "../fullstory/index";
import Konami from "../konami/index";
import Loading from "../loading/index";
import { type LoadingProps } from "../loading/loading";
import Location from "../location/index";
import Storage from "../storage/index";
import type { WithChildren } from "../type";
import { useRecordApplication } from "./use-record-application";

interface ContainerProps extends WithChildren {
	conf: IConfiguration;
}

function Container(props: ContainerProps) {
	useRecordApplication(props.conf.application);

	return <React.Fragment>{props.children}</React.Fragment>;
}
Container.displayName = "@theholocron/bootstrap-component/Container";

/** Props for {@link Bootstrap}. */
export interface BootstrapProps extends WithChildren, Pick<LoadingProps, "loader"> {
	/** The application configuration. */
	conf: IConfiguration;
	/**
	 * Turns FullStory on, nested inside `Environment` so its `devMode` follows the environment. Leave it out and no
	 * `FullStory.Provider` is rendered, so `useFullStory` throws.
	 */
	fullstory?: Omit<FullStoryProps, "children">;
}

/**
 * Sets an application up: it nests the configuration, environment, session storage, loading, location and
 * Konami providers (and FullStory when `fullstory` is given), and records the application and environment in the session store. Render it once, at the
 * root of the application.
 *
 * Accessibility: the providers add no markup. While loading, the `loader` replaces the page, so make it announce
 * itself (`role="status"` and a name).
 *
 * @example
 * ```tsx
 * <Bootstrap conf={{ application: { id: "my-app", name: "My App" } }} loader={<Spinner />}>
 *   <App />
 * </Bootstrap>
 * ```
 */
export function Bootstrap(props: BootstrapProps) {
	return (
		<Configuration.Provider conf={props.conf}>
			<Environment.Provider>
				<Storage.Provider conf={props.conf.application}>
					<Loading.Provider loader={props.loader}>
						<Location.Provider>
							<Container conf={props.conf}>
								<Konami.Provider>
									{props.fullstory === undefined ? (
										props.children
									) : (
										<FullStory.Provider {...props.fullstory}>{props.children}</FullStory.Provider>
									)}
								</Konami.Provider>
							</Container>
						</Location.Provider>
					</Loading.Provider>
				</Storage.Provider>
			</Environment.Provider>
		</Configuration.Provider>
	);
}
/** The name React DevTools shows. */
Bootstrap.displayName = "@theholocron/bootstrap-component";
