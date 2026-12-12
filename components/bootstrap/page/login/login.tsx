"use client";

import { Bootstrap } from "../../src/";
import { Loader } from "../../src/loading/loading.mock";
import { useAuth } from "../inbox/auth/";
import { Login } from "./form";

const conf = {
	application: {
		description: "This is a description for a mock application.",
		id: "bootstrap-app",
		name: "Bootstrap App",
	},
};

/** The login page: the login view inside `Bootstrap`, signing in through `useAuth`. */
export function LoginPage() {
	const [, logIn] = useAuth();

	return (
		<Bootstrap conf={conf} loader={<Loader />}>
			<Login onLogIn={logIn} />
		</Bootstrap>
	);
}
