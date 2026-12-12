import * as React from "react";

import { useLoading } from "../loading/index";
import { useStorage } from "../storage/index";

export function Loading() {
	const { setLoading } = useLoading();

	React.useEffect(() => {
		setLoading?.(true);
	}, [setLoading]);

	return <React.Fragment>test</React.Fragment>;
}

/** Shows what Bootstrap recorded in the session store, once the button is pressed. */
export function Session() {
	const storage = useStorage();
	const [session, setSession] = React.useState<object>({});

	return (
		<div>
			<button onClick={() => setSession({ ...storage.getAll() })} type="button">
				Read session
			</button>
			<pre data-testid="session">{JSON.stringify(session, null, 2)}</pre>
		</div>
	);
}
