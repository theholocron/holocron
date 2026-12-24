import { createHmac, timingSafeEqual } from "node:crypto";

/** The Clerk user fields a webhook carries (the subset that is stable across API versions). */
export interface ClerkWebhookUser {
	id: string;
	first_name?: string | null;
	last_name?: string | null;
	image_url?: string | null;
	username?: string | null;
	primary_email_address_id?: string | null;
	email_addresses?: { id: string; email_address: string }[];
	public_metadata?: Record<string, unknown>;
	created_at?: number;
	updated_at?: number;
}

/** What Clerk sends for a deleted object. */
export interface ClerkWebhookDeleted {
	id?: string;
	object?: string;
	deleted?: boolean;
}

/** A Clerk webhook event: `type` names it, `data` is its payload. */
export interface ClerkWebhookEventOf<Type extends string, Data> {
	type: Type;
	object?: "event";
	data: Data;
	timestamp?: number;
	instance_id?: string;
}

export type ClerkUserCreatedEvent = ClerkWebhookEventOf<"user.created", ClerkWebhookUser>;
export type ClerkUserUpdatedEvent = ClerkWebhookEventOf<"user.updated", ClerkWebhookUser>;
export type ClerkUserDeletedEvent = ClerkWebhookEventOf<"user.deleted", ClerkWebhookDeleted>;

/** An event type this package does not model; its `data` is untyped. */
export type ClerkOtherEvent = ClerkWebhookEventOf<string, Record<string, unknown>>;

/** Every event `verifyWebhook` can return. Narrow on `type`; a type not listed falls to `ClerkOtherEvent`. */
export type ClerkWebhookEvent = ClerkUserCreatedEvent | ClerkUserUpdatedEvent | ClerkUserDeletedEvent | ClerkOtherEvent;

/** Why a webhook was rejected. */
export type ClerkWebhookErrorCode =
	| "missing_headers"
	| "invalid_secret"
	| "invalid_timestamp"
	| "timestamp_too_old"
	| "timestamp_too_new"
	| "invalid_signature"
	| "invalid_payload";

/** Thrown by `verifyWebhook`; `code` says why the webhook was rejected. */
export class ClerkWebhookVerificationError extends Error {
	readonly code: ClerkWebhookErrorCode;

	constructor(code: ClerkWebhookErrorCode, message: string) {
		super(message);
		this.name = "ClerkWebhookVerificationError";
		this.code = code;
	}
}

/** The three Svix headers Clerk signs a webhook with, as a plain object or a `Headers`. */
export type ClerkWebhookHeaders = Headers | Record<string, string | string[] | undefined>;

export interface VerifyWebhookOptions {
	/** Seconds a timestamp may differ from now, either way. Defaults to 300. */
	toleranceSeconds?: number;
	/** The current time in milliseconds. Defaults to `Date.now()`; for tests. */
	now?: number;
}

const DEFAULT_TOLERANCE_SECONDS = 300;
const SECRET_PREFIX = "whsec_";

function headerValue(headers: ClerkWebhookHeaders, name: string): string | undefined {
	if (headers instanceof Headers) return headers.get(name) ?? undefined;
	for (const [key, value] of Object.entries(headers)) {
		if (key.toLowerCase() === name) return Array.isArray(value) ? value[0] : value;
	}
	return undefined;
}

function secretKey(secret: string): Buffer {
	const raw = secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret;
	const key = Buffer.from(raw, "base64");
	if (key.length === 0) {
		throw new ClerkWebhookVerificationError("invalid_secret", "The webhook signing secret is empty or not base64.");
	}
	return key;
}

function matches(expected: Buffer, candidate: string): boolean {
	const given = Buffer.from(candidate, "base64");
	return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Verifies a Clerk webhook (a Svix delivery) and returns its event.
 *
 * Pass the raw request body (not re-serialised JSON), the `svix-id`, `svix-timestamp` and `svix-signature`
 * headers, and the endpoint's signing secret (`whsec_...`). Throws `ClerkWebhookVerificationError` on missing
 * headers, a timestamp outside the tolerance, a signature that does not match, or a body that is not an event.
 */
export function verifyWebhook(
	body: string,
	headers: ClerkWebhookHeaders,
	secret: string,
	options: VerifyWebhookOptions = {}
): ClerkWebhookEvent {
	const id = headerValue(headers, "svix-id");
	const timestamp = headerValue(headers, "svix-timestamp");
	const signature = headerValue(headers, "svix-signature");
	if (!id || !timestamp || !signature) {
		throw new ClerkWebhookVerificationError(
			"missing_headers",
			"Missing svix-id, svix-timestamp or svix-signature header."
		);
	}

	const key = secretKey(secret);

	const sent = Number(timestamp);
	if (!Number.isFinite(sent)) {
		throw new ClerkWebhookVerificationError("invalid_timestamp", "The svix-timestamp header is not a number.");
	}
	const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
	const nowSeconds = Math.floor((options.now ?? Date.now()) / 1000);
	if (nowSeconds - sent > tolerance) {
		throw new ClerkWebhookVerificationError("timestamp_too_old", "The webhook timestamp is too old.");
	}
	if (sent - nowSeconds > tolerance) {
		throw new ClerkWebhookVerificationError("timestamp_too_new", "The webhook timestamp is too far in the future.");
	}

	const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();
	const valid = signature.split(" ").some((part) => {
		const [version, value] = part.split(",");
		return version === "v1" && value !== undefined && matches(expected, value);
	});
	if (!valid) {
		throw new ClerkWebhookVerificationError("invalid_signature", "No matching webhook signature.");
	}

	let event: unknown;
	try {
		event = JSON.parse(body);
	} catch {
		throw new ClerkWebhookVerificationError("invalid_payload", "The webhook body is not valid JSON.");
	}
	if (
		typeof event !== "object" ||
		event === null ||
		typeof (event as { type?: unknown }).type !== "string" ||
		typeof (event as { data?: unknown }).data !== "object" ||
		(event as { data?: unknown }).data === null
	) {
		throw new ClerkWebhookVerificationError("invalid_payload", "The webhook body is not a Clerk event.");
	}
	return event as ClerkWebhookEvent;
}
