import { useRouter } from "next/navigation";
import * as React from "react";

import type { CurrentUser } from "./use-auth";

/**
 * Sends a visitor who is not signed in to `/login`.
 *
 * @param user - The signed-in user, if any.
 */
export function useRequireUser(user: CurrentUser) {
	const router = useRouter();

	React.useEffect(() => {
		if (!user?.token) {
			router.push("/login");
		}
	}, [router, user?.token]);
}
