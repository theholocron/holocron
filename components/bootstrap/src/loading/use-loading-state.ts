import * as React from "react";

/**
 * A loading flag and the function that sets it, in one object that only changes when the flag does.
 *
 * @returns `isLoading` (off at first) and `setLoading`.
 */
export function useLoadingState() {
	const [isLoading, setLoading] = React.useState(false);

	return React.useMemo(() => ({ isLoading, setLoading }), [isLoading]);
}
