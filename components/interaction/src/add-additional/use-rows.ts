import * as React from "react";

/**
 * The rows of a growable list, by id. It starts with one row (`0`), and an id is never used twice.
 *
 * @returns The `ids` in order, `add()` to append a row and `remove(id)` to drop one.
 */
export function useRows() {
	const [ids, setIds] = React.useState([0]);
	const nextId = React.useRef(1);

	return {
		ids,
		add: () => {
			const id = nextId.current++;
			setIds((current) => [...current, id]);
		},
		remove: (id: number) => setIds((current) => current.filter((row) => row !== id)),
	};
}
