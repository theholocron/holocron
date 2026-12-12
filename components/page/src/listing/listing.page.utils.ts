/** What the listing area of the page shows. */
export type ListingStatus = "loading" | "error" | "empty" | "ready";

/** What decides which state the listing area is in. */
export interface ListingStatusState {
	/** Whether the users are still loading. */
	isLoading: boolean;
	/** Why loading failed, if it did. */
	error?: Error | string;
	/** How many users there are. */
	count: number;
}

/**
 * Which of the page's states to render. Loading wins over a failure, and a failure over an empty list.
 *
 * @param state - Whether it is loading, the failure if any and the number of users.
 * @returns The state to render.
 */
export function getListingStatus(state: ListingStatusState): ListingStatus {
	if (state.isLoading) {
		return "loading";
	}

	if (state.error) {
		return "error";
	}

	return state.count === 0 ? "empty" : "ready";
}
