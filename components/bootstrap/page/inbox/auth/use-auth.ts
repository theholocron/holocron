"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

/** Options for the sign-in request. */
export interface AuthOptions {
	headers?: { [key: string]: string };
	body?: string;
}

/** A signed-in user. */
export interface User {
	id: string;
	name: string;
	token?: string;
}

/** The signed-in user, or `null` when nobody is signed in. */
export type CurrentUser = User | null;

/** The answer of the sign-in request. */
export interface AuthResponse {
	user: User;
}

async function authenticate(options: AuthOptions): Promise<AuthResponse> {
	const res = await fetch("/authenticate", {
		method: "POST",
		...options,
	});

	if (!res.ok) {
		throw new Error(`Could not sign in: ${res.status}`);
	}

	return (await res.json()) as AuthResponse;
}

// Define the action type for the reducer
type AuthAction = { type: "LOG_IN"; user: User } | { type: "LOG_OUT" };

// Reducer function for managing user state
/** Applies an authentication action to the user: log in sets it, log out clears it, an unknown action changes nothing. */
export function reducer(user: CurrentUser, action: AuthAction): CurrentUser {
	switch (action.type) {
		case "LOG_IN":
			return action.user;
		case "LOG_OUT":
			return null;
		default:
			return user;
	}
}

// Define the credentials type for login
/** What a user signs in with. */
export interface Credentials {
	username: string;
	password: string;
}

/**
 * Holds the signed-in user and a function that signs in.
 *
 * @returns A tuple: the user (`null` until signed in) and `logIn(credentials)`, which posts the credentials to
 * `/authenticate` and, on success, stores the user and goes to `/inbox`. A refused sign-in is logged and changes nothing.
 *
 * @example
 * ```tsx
 * const [user, logIn] = useAuth();
 * ```
 */
export function useAuth(): [CurrentUser, (credentials: Credentials) => void] {
	const [user, dispatch] = React.useReducer(reducer, null);
	const router = useRouter();

	const logIn = ({ username, password }: Credentials) => {
		authenticate({ body: JSON.stringify({ username, password }) })
			.then(({ user }) => {
				dispatch({ type: "LOG_IN", user });
				router.push("/inbox");
			})
			.catch((error) => {
				console.error(error);
			});
	};

	return [user, logIn];
}
