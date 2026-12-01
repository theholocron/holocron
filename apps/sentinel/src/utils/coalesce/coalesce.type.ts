/** A computation for one key that is running now, and whether another delivery arrived while it ran. */
export interface Flight<T> {
	/** Set by a delivery that arrived while the computation ran: it runs once more when it ends. */
	again: boolean;
	/** True while the last run the flight is allowed to make is executing: a delivery arriving now is not covered by it. */
	final?: boolean;
	/** Settles with the result of the last run. */
	done: Promise<T>;
}
