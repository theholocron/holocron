import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { ClerkWebhookVerificationError, verifyWebhook } from "./verify.js";

const SECRET = `whsec_${Buffer.from("test-signing-secret-bytes").toString("base64")}`;
const NOW_MS = 1_700_000_000_000;
const NOW_S = NOW_MS / 1000;
const BODY = JSON.stringify({ type: "user.created", data: { id: "user_1", email_addresses: [] } });

function sign(body: string, id: string, ts: number, secret = SECRET): string {
	const key = Buffer.from(secret.slice("whsec_".length), "base64");
	return `v1,${createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64")}`;
}

function headers(body = BODY, ts = NOW_S, secret = SECRET) {
	return { "svix-id": "msg_1", "svix-timestamp": String(ts), "svix-signature": sign(body, "msg_1", ts, secret) };
}

function codeOf(fn: () => unknown): string | undefined {
	try {
		fn();
	} catch (error) {
		if (error instanceof ClerkWebhookVerificationError) return error.code;
		throw error;
	}
	return undefined;
}

describe("verifyWebhook", () => {
	it("returns the typed event for a valid signature", () => {
		const event = verifyWebhook(BODY, headers(), SECRET, { now: NOW_MS });
		expect(event.type).toBe("user.created");
		expect(event.data).toMatchObject({ id: "user_1" });
	});

	it("accepts a Headers object and any header case", () => {
		const h = new Headers(headers());
		expect(verifyWebhook(BODY, h, SECRET, { now: NOW_MS }).type).toBe("user.created");
		const upper = {
			"Svix-Id": "msg_1",
			"Svix-Timestamp": String(NOW_S),
			"Svix-Signature": sign(BODY, "msg_1", NOW_S),
		};
		expect(verifyWebhook(BODY, upper, SECRET, { now: NOW_MS }).type).toBe("user.created");
	});

	it("reports a plain object with no headers, and a Headers object missing one, as missing headers", () => {
		expect(codeOf(() => verifyWebhook(BODY, {}, SECRET, { now: NOW_MS }))).toBe("missing_headers");
		const partial = new Headers({ "svix-id": "msg_1" });
		expect(codeOf(() => verifyWebhook(BODY, partial, SECRET, { now: NOW_MS }))).toBe("missing_headers");
	});

	it("accepts a signing secret given without the whsec_ prefix", () => {
		const bare = SECRET.slice("whsec_".length);
		expect(verifyWebhook(BODY, headers(BODY, NOW_S, SECRET), bare, { now: NOW_MS }).type).toBe("user.created");
	});

	it("accepts any matching signature in a space-separated list", () => {
		const h = { ...headers(), "svix-signature": `v1,AAAA ${sign(BODY, "msg_1", NOW_S)}` };
		expect(verifyWebhook(BODY, h, SECRET, { now: NOW_MS }).type).toBe("user.created");
	});

	it("rejects a tampered body", () => {
		const tampered = BODY.replace("user_1", "user_2");
		expect(codeOf(() => verifyWebhook(tampered, headers(), SECRET, { now: NOW_MS }))).toBe("invalid_signature");
	});

	it("rejects the wrong secret", () => {
		const other = `whsec_${Buffer.from("another-secret").toString("base64")}`;
		expect(codeOf(() => verifyWebhook(BODY, headers(), other, { now: NOW_MS }))).toBe("invalid_signature");
	});

	it("rejects missing headers", () => {
		const { "svix-signature": _omit, ...rest } = headers();
		expect(codeOf(() => verifyWebhook(BODY, rest, SECRET, { now: NOW_MS }))).toBe("missing_headers");
		expect(codeOf(() => verifyWebhook(BODY, {}, SECRET, { now: NOW_MS }))).toBe("missing_headers");
	});

	it("rejects a stale timestamp", () => {
		const old = NOW_S - 301;
		expect(codeOf(() => verifyWebhook(BODY, headers(BODY, old), SECRET, { now: NOW_MS }))).toBe(
			"timestamp_too_old"
		);
	});

	it("rejects a timestamp from the future", () => {
		const future = NOW_S + 301;
		expect(codeOf(() => verifyWebhook(BODY, headers(BODY, future), SECRET, { now: NOW_MS }))).toBe(
			"timestamp_too_new"
		);
	});

	it("honours toleranceSeconds", () => {
		const old = NOW_S - 600;
		const h = headers(BODY, old);
		expect(codeOf(() => verifyWebhook(BODY, h, SECRET, { now: NOW_MS }))).toBe("timestamp_too_old");
		expect(verifyWebhook(BODY, h, SECRET, { now: NOW_MS, toleranceSeconds: 900 }).type).toBe("user.created");
	});

	it("uses the current time by default", () => {
		const ts = Math.floor(Date.now() / 1000);
		expect(verifyWebhook(BODY, headers(BODY, ts), SECRET).type).toBe("user.created");
	});

	it("rejects a non-numeric timestamp", () => {
		const h = { ...headers(), "svix-timestamp": "soon" };
		expect(codeOf(() => verifyWebhook(BODY, h, SECRET, { now: NOW_MS }))).toBe("invalid_timestamp");
	});

	it("rejects an empty secret", () => {
		expect(codeOf(() => verifyWebhook(BODY, headers(), "whsec_", { now: NOW_MS }))).toBe("invalid_secret");
	});

	it("rejects a signed body that is not JSON or not an event", () => {
		for (const body of ["not json", JSON.stringify([1]), JSON.stringify({ type: "x" }), "null"]) {
			expect(codeOf(() => verifyWebhook(body, headers(body), SECRET, { now: NOW_MS }))).toBe("invalid_payload");
		}
	});

	it("takes the first value of an array header and ignores other signature versions", () => {
		const h = { ...headers(), "svix-id": ["msg_1", "msg_2"] };
		expect(verifyWebhook(BODY, h, SECRET, { now: NOW_MS }).type).toBe("user.created");
		const v2 = { ...headers(), "svix-signature": `v2,${sign(BODY, "msg_1", NOW_S).slice(3)}` };
		expect(codeOf(() => verifyWebhook(BODY, v2, SECRET, { now: NOW_MS }))).toBe("invalid_signature");
	});
});
