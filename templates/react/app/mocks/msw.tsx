import React from "react";

export type WithChildren = Readonly<{
	children: React.ReactNode;
}>;

// The dev server and `pnpm preview` (built with `--mode mock`) answer from the mock worker; a real build does not.
const mocking = import.meta.env.MODE === "development" || import.meta.env.MODE === "mock";

// Module-level promise so StrictMode double-renders don't trigger a second start().
let starting: Promise<unknown> | undefined;

export function Provider(props: WithChildren) {
	const [ready, setReady] = React.useState(!mocking);

	React.useEffect(() => {
		if (!mocking) {
			return;
		}

		let active = true;
		starting ??= import("./browser").then(({ worker }) => worker.start());
		// A worker that fails to start must not leave the app blank: render, and let the requests fail where they are made.
		void starting
			.catch((error: unknown) => console.error(error))
			.then(() => {
				if (active) {
					setReady(true);
				}
			});

		return () => {
			active = false;
		};
	}, []);

	return ready ? props.children : null;
}
