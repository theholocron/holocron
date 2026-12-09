import type { AddressInfo } from "node:net";

import { describe, expect, it } from "vitest";

import { createContainerServer } from "../create-container-server/index.js";
import { shutDownContainerServer } from "./shut-down-container-server.js";

async function listening(webhook?: Parameters<typeof createContainerServer>[0]["webhook"]) {
	const container = createContainerServer({
		env: {} as never,
		logger: { error: () => undefined },
		...(webhook ? { webhook } : {}),
	});
	await new Promise<void>((resolve) => container.server.listen(0, "127.0.0.1", resolve));
	const { port } = container.server.address() as AddressInfo;
	return { ...container, url: `http://127.0.0.1:${port}` };
}

describe("shutDownContainerServer", () => {
	it("stops accepting connections at once and waits for the work started after a response", async () => {
		let finish!: () => void;
		const longWork = new Promise<void>((resolve) => {
			finish = resolve;
		});
		const webhook = async (
			_request: Request,
			_env: unknown,
			options?: { waitUntil?: (p: Promise<unknown>) => void }
		) => {
			options?.waitUntil?.(longWork);
			return new Response(null, { status: 202 });
		};
		const container = await listening(webhook as never);
		await fetch(`${container.url}/api/webhook`, { method: "POST", body: "{}" });
		expect(container.work.pending()).toBe(1);

		let result: Awaited<ReturnType<typeof shutDownContainerServer>> | undefined;
		const shutdown = shutDownContainerServer(container, 5_000).then((value) => {
			result = value;
		});

		// no new delivery gets in while the old work runs
		await expect(fetch(`${container.url}/healthz`)).rejects.toThrow();
		expect(result).toBeUndefined();

		finish();
		await shutdown;
		expect(result).toEqual({ drained: true, pending: 0 });
	});

	it("gives up after the drain time, says how much was left, and closes what is open", async () => {
		const webhook = async (
			_request: Request,
			_env: unknown,
			options?: { waitUntil?: (p: Promise<unknown>) => void }
		) => {
			options?.waitUntil?.(new Promise<void>(() => undefined));
			return new Response(null, { status: 202 });
		};
		const container = await listening(webhook as never);
		await fetch(`${container.url}/api/webhook`, { method: "POST", body: "{}" });

		const closed = new Promise<void>((resolve) => container.server.once("close", () => resolve()));
		expect(await shutDownContainerServer(container, 30)).toEqual({ drained: false, pending: 1 });
		await closed;
	});

	it("drains at once and closes when nothing is running", async () => {
		const container = await listening();
		const closed = new Promise<void>((resolve) => container.server.once("close", () => resolve()));
		expect(await shutDownContainerServer(container, 1_000)).toEqual({ drained: true, pending: 0 });
		await closed;
	});

	it("does not throw for a server that is not listening", async () => {
		const container = createContainerServer({ env: {} as never, logger: { error: () => undefined } });
		await expect(shutDownContainerServer(container, 10)).resolves.toEqual({ drained: true, pending: 0 });
	});
});
