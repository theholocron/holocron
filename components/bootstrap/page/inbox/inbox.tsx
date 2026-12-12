"use client";

import { Bootstrap } from "../../src/";
import { Loader } from "../../src/loading/loading.mock";
import { useAuth } from "../inbox/auth/";
import { useRequireUser } from "../inbox/auth/use-require-user";
import { Inbox } from "./box";

const conf = {
	application: {
		description: "This is a description for a mock application.",
		id: "bootstrap-app",
		name: "Bootstrap App",
	},
};

/**
 * The inbox page. A visitor who is not signed in is sent to `/login`; the inbox renders inside `Bootstrap`.
 */
export function InboxPage() {
	const [user] = useAuth();
	useRequireUser(user);

	return (
		<Bootstrap conf={conf} loader={<Loader />}>
			<Inbox />
		</Bootstrap>
	);
}
