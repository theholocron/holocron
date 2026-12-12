"use client";

import * as React from "react";
import { Button, H1, Input, Label, Text, YStack } from "tamagui";

import { useKonami, useLocation } from "../../src/";
import type { Credentials } from "../inbox/auth";
import { getCredentials } from "./form.utils";
import { AnimatedImage } from "./konami";
import { useSignedOut } from "./use-signed-out";

/** Props for {@link LoginForm}. */
export interface LoginFormProps {
	onSubmit: (formData: Credentials) => void;
}

/**
 * The sign-in form. It calls `onSubmit` with the email address (as `username`) and the password once both are filled in.
 *
 * Accessibility: both fields are required and labelled.
 */
export function LoginForm(props: LoginFormProps) {
	const { onSubmit } = props;

	return (
		<form
			className="login-form-container"
			onSubmit={(event) => {
				event.preventDefault();
				const credentials = getCredentials(new FormData(event.currentTarget));

				if (credentials) {
					onSubmit(credentials);
				}
			}}
		>
			<YStack gap={4} marginBottom={10}>
				<Label htmlFor="email">
					Email address <span aria-hidden>*</span>
				</Label>
				<Input autoComplete="email" id="email" name="email" required type="email" />
			</YStack>
			<YStack gap={4}>
				<Label htmlFor="password">
					Password <span aria-hidden>*</span>
				</Label>
				<Input id="password" name="password" required type="password" />
			</YStack>
			<Button marginTop="xl" theme="primary" type="submit" width="100%">
				Sign in
			</Button>
		</form>
	);
}

/** Props for {@link Login}. */
export interface LoginProps {
	onLogIn: (credentials: Credentials) => void;
}

/**
 * The login view: the sign-in form, the picture that slides across the page when the Konami code is entered, and the
 * user's location when it is known. It marks the user as signed out, so it needs the providers of `Bootstrap`.
 */
export function Login(props: LoginProps) {
	const hasKonamiCodeEntered = useKonami();
	const { location } = useLocation();
	useSignedOut();

	return (
		<React.Fragment>
			<YStack marginBlock={40} marginInline="auto" maxWidth={420} width="100%">
				<H1 textAlign="center">Taskbox</H1>
				<Text fontSize={14} marginTop={5} opacity={0.6} textAlign="center">
					Sign in to your account
				</Text>
				<YStack borderColor="borderColor" borderRadius="md" borderWidth={1} marginTop={30} padding={30}>
					<LoginForm onSubmit={props.onLogIn} />
				</YStack>
			</YStack>
			{hasKonamiCodeEntered && <AnimatedImage />}
			{location && (
				<Text fontSize={14} marginTop={5} opacity={0.6} textAlign="center">
					Current location: {location.latitude}, {location.longitude}
				</Text>
			)}
		</React.Fragment>
	);
}
