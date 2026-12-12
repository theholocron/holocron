import * as React from "react";

import { useStorage } from "../../src/";

/** Records the user as signed out. It needs a `Storage.Provider` above it. */
export function useSignedOut() {
	const storage = useStorage();

	React.useEffect(() => {
		storage.sendTo("user.isLoggedIn", false);
	}, [storage]);
}
