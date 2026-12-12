import type { Credentials } from "../inbox/auth";

/**
 * The credentials in the sign-in form's data. The email address is the username.
 *
 * @param data - The form's data.
 * @returns The credentials, or `null` while either field is empty.
 */
export function getCredentials(data: FormData): Credentials | null {
	const username = data.get("email");
	const password = data.get("password");

	if (typeof username === "string" && username && typeof password === "string" && password) {
		return { username, password };
	}

	return null;
}
