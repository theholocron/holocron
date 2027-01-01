import { createPrivateKey } from "node:crypto";

import type { AscCredentials } from "./context.js";

/**
 * Normalize the line endings of a complete .p8 file: CI may hold real CRLF, escaped CRLF or escaped LF.
 * The API signer and Xcode must receive the same PEM. No other encoding is inferred.
 *
 * @param text - The environment value holding the private key.
 */
export function normalizePrivateKey(text: string): string {
	return text.replaceAll("\\r\\n", "\n").replaceAll("\\n", "\n").replaceAll("\r\n", "\n");
}

/**
 * Check the shape of a team API key before any request. Returns a safe field name and remediation, never its value.
 * This checks the format, not whether Apple accepts the key.
 *
 * @param credentials - The team's key.
 */
export function teamKeyProblem(credentials: AscCredentials): string | undefined {
	if (!/^[A-Z0-9]{10}$/.test(credentials.keyId))
		return "KEY_ID must be the ten-character App Store Connect key ID";
	if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(credentials.issuerId))
		return "ISSUER_ID must be the team issuer UUID (not an Apple Developer Team ID)";
	const pem = normalizePrivateKey(credentials.privateKey).trim();
	if (!/^-----BEGIN PRIVATE KEY-----\n[A-Za-z0-9+/=\n]+\n-----END PRIVATE KEY-----$/.test(pem))
		return "PRIVATE_KEY must contain the complete unencrypted PKCS#8 .p8 PEM file";
	try {
		const key = createPrivateKey(pem);
		if (key.asymmetricKeyType === "ec" && key.asymmetricKeyDetails?.namedCurve === "prime256v1") return undefined;
	} catch {
		// Crypto errors may include input details; report only the required format.
	}
	return "PRIVATE_KEY must contain a valid P-256 EC private key";
}
