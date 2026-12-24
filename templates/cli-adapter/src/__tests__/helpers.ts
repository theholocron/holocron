// Shared test helpers: capture stdout and stderr, and stub `fetch`.

import { type Mock, vi } from "vitest";

import type { Io } from "../output";

export interface CapturedIo {
	io: Io;
	stdout: string[];
	stderr: string[];
}

export function captureIo(): CapturedIo {
	const stdout: string[] = [];
	const stderr: string[] = [];
	const io: Io = {
		stdout: (line) => stdout.push(line),
		stderr: (line) => stderr.push(line),
		// Identity functions: tests assert on plain text without ANSI noise.
		colors: {
			success: (s) => s,
			error: (s) => s,
			warn: (s) => s,
			hint: (s) => s,
			bold: (s) => s,
			resource: (s) => s,
		},
	};
	return { io, stdout, stderr };
}

export interface FetchCall {
	url: string;
	method: string;
	headers: Record<string, string>;
	body: unknown;
}

export interface FetchStub {
	fetch: typeof fetch;
	calls: FetchCall[];
	mock: Mock;
}

/** A `fetch` that answers the given responses in order; an object body is JSON-stringified. */
export function stubFetch(responses: Array<{ status?: number; body?: unknown }>): FetchStub {
	const calls: FetchCall[] = [];
	let i = 0;
	const mock = vi.fn(async (input: string | URL, init?: RequestInit) => {
		calls.push({
			url: typeof input === "string" ? input : input.toString(),
			method: (init?.method ?? "GET").toUpperCase(),
			headers: (init?.headers as Record<string, string>) ?? {},
			body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
		});
		const next = responses[i++] ?? { status: 200, body: {} };
		const text = typeof next.body === "string" ? next.body : JSON.stringify(next.body ?? {});
		return new Response(text, { status: next.status ?? 200 });
	});
	return { fetch: mock as unknown as typeof fetch, calls, mock };
}
