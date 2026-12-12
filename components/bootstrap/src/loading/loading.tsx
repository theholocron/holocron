import * as React from "react";

import type { WithChildren } from "../type";
import { useLoadingState } from "./use-loading-state";

/** The loading state a {@link Provider} shares. */
export interface ILoading {
	/** Whether the application is loading. */
	isLoading?: boolean;
	/** Sets whether the application is loading. */
	setLoading?: (isLoading: boolean) => void;
}

const Context = React.createContext<ILoading | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Loading";

/** Props for the loading {@link Provider}. */
export interface LoadingProps extends WithChildren {
	/** What to render in place of `children` while loading: an element, or a component. */
	loader: React.ReactElement | (() => React.ReactElement);
}

/**
 * Shares a loading state. While it is on, the `loader` is rendered in place of `children` (the children are
 * unmounted, so keep state you need outside them). Read and change it with {@link useLoading}.
 *
 * A loader should tell assistive technology that something is loading, for example with `role="status"`
 * and an accessible name.
 *
 * Accessibility: the `loader` replaces the content, so make it announce itself (`role="status"` and a name).
 *
 * @example
 * ```tsx
 * <Loading.Provider loader={<Spinner />}>
 *   <App />
 * </Loading.Provider>
 * ```
 */
export function Provider(props: LoadingProps) {
	const { children, loader: Loader } = props;

	const value = useLoadingState();

	return (
		<Context value={value}>
			{value.isLoading ? typeof Loader === "function" ? <Loader /> : Loader : children}
		</Context>
	);
}
Provider.displayName = "@theholocron/bootstrap-component/Loading";

/**
 * Reads and changes the loading state.
 *
 * @returns `isLoading` and `setLoading` from the nearest `Loading.Provider`.
 * @throws When called outside a `Loading.Provider`.
 */
export function useLoading(): ILoading {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error("useLoading must be used within Loading.Provider!");
	}

	return context;
}
