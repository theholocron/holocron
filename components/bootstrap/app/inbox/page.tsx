"use client";

import { Inbox } from "../../page/inbox/box";
import { Bootstrap } from "../../src/";
import { Loader } from "../../src/loading/loading.mock";

const conf = {
	application: {
		description: "This is a description for a mock application.",
		id: "bootstrap-app",
		name: "Bootstrap App",
	},
};

/** The `/inbox` route: the inbox, inside `Bootstrap`. */
export default function InboxPage() {
	return (
		<Bootstrap conf={conf} loader={<Loader />}>
			<Inbox />
		</Bootstrap>
	);
}
