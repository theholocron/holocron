import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { convertCollection } from "./convert-collection.js";
import { requestScript, SCRIPT_BEGIN, SCRIPT_END, withoutRequestScript, withRequestScript } from "./request-script.js";

interface Sent {
	url: string;
	headers: Record<string, string>;
	vars: Record<string, string>;
}

/** Runs the generated script against a stand-in for Bruno's `bru` and `req`, and returns what the request would send. */
function run(options: {
	processEnv?: Record<string, string>;
	envVars?: Record<string, string>;
	url?: string;
	headers?: Record<string, string>;
	secrets?: string[];
}): Sent {
	const sent: Sent = { url: options.url ?? "{{baseUrl}}/ping", headers: { ...options.headers }, vars: {} };
	const bru = {
		getProcessEnv: (name: string) => options.processEnv?.[name],
		getEnvVar: (name: string) => options.envVars?.[name],
		getVar: (name: string) => sent.vars[name],
		setVar: (name: string, value: string) => {
			sent.vars[name] = value;
		},
	};
	const req = {
		getUrl: () => sent.url,
		setUrl: (url: string) => {
			sent.url = url;
		},
		getHeaders: () => sent.headers,
		deleteHeader: (name: string) => {
			delete sent.headers[name];
		},
	};
	runInNewContext(requestScript({ secrets: options.secrets ?? [] }).join("\n"), { bru, req });
	return sent;
}

describe("the generated request script: the base URL", () => {
	it("points the request at HOLOCRON_BASE_URL, the path kept", () => {
		const sent = run({ processEnv: { HOLOCRON_BASE_URL: "https://pr-9.example.dev/" } });
		expect(sent.url).toBe("https://pr-9.example.dev/ping");
		expect(sent.vars.baseUrl).toBe("https://pr-9.example.dev/");
	});

	it("replaces the host of a URL that is already absolute", () => {
		const sent = run({ url: "http://127.0.0.1:3000/a/b?c=1", processEnv: { HOLOCRON_BASE_URL: "https://x.dev" } });
		expect(sent.url).toBe("https://x.dev/a/b?c=1");
	});

	it("leaves the collection's URL alone when it is not set", () => {
		const sent = run({});
		expect(sent.url).toBe("{{baseUrl}}/ping");
		expect(sent.vars).toEqual({});
	});

	it("leaves it alone when the value was never filled in", () => {
		const sent = run({ processEnv: { HOLOCRON_BASE_URL: "{{process.env.HOLOCRON_BASE_URL}}" } });
		expect(sent.url).toBe("{{baseUrl}}/ping");
	});
});

describe("the generated request script: secrets", () => {
	const headers = { Authorization: "Bearer {{authToken}}", "x-other": "keep" };

	it("does not send a header whose secret was never filled in", () => {
		const sent = run({ secrets: ["authToken"], envVars: { authToken: "{{process.env.DEV_TOKEN}}" }, headers });
		expect(sent.headers).toEqual({ "x-other": "keep" });
		expect(sent.vars.authToken).toBe("");
	});

	it("does not send a header that refers to the template text itself", () => {
		const sent = run({ headers: { "x-key": "{{process.env.DEV_KEY}}", "x-other": "keep" } });
		expect(sent.headers).toEqual({ "x-other": "keep" });
	});

	it("sends a secret that is filled in", () => {
		const sent = run({ secrets: ["authToken"], envVars: { authToken: "abc" }, headers });
		expect(sent.headers).toEqual(headers);
		expect(sent.vars).toEqual({});
	});
});

describe("withRequestScript", () => {
	const collection = { info: { name: "Demo" }, item: [] };
	const own = { listen: "prerequest", script: { type: "text/javascript", exec: ["const mine = 1;"] } };

	it("adds the block as the collection's pre-request script", () => {
		const out = withRequestScript(collection, { secrets: [] }) as {
			event: { listen: string; script: { exec: string[] } }[];
		};
		expect(out.event).toHaveLength(1);
		expect(out.event[0]?.script.exec[0]).toBe(SCRIPT_BEGIN);
		expect(out.event[0]?.script.exec.at(-1)).toBe(SCRIPT_END);
	});

	it("puts the block before the collection's own script and keeps the other events", () => {
		const test = { listen: "test", script: { exec: ["x"] } };
		const out = withRequestScript({ ...collection, event: [test, own] }, { secrets: [] }) as {
			event: { listen: string; script: { exec: string[] } }[];
		};
		expect(out.event).toHaveLength(2);
		expect(out.event[0]).toBe(test);
		expect(out.event[1]?.script.exec.slice(-1)).toEqual(["const mine = 1;"]);
		expect(out.event[1]?.script.exec[0]).toBe(SCRIPT_BEGIN);
	});

	it("does not add the block twice", () => {
		const once = withRequestScript(collection, { secrets: [] });
		expect(withRequestScript(once, { secrets: [] })).toBe(once);
	});

	it("returns the collection as it is without options or when it is not an object", () => {
		expect(withRequestScript(collection, undefined)).toBe(collection);
		expect(withRequestScript(null, { secrets: [] })).toBeNull();
	});
});

describe("withoutRequestScript", () => {
	it("takes out the block and keeps the collection's own script", () => {
		const added = withRequestScript(
			{ event: [{ listen: "prerequest", script: { exec: ["const mine = 1;"] } }] },
			{ secrets: [] }
		) as Record<string, unknown>;
		expect(withoutRequestScript(added)).toEqual({
			event: [{ listen: "prerequest", script: { type: "text/javascript", exec: ["const mine = 1;"] } }],
		});
	});

	it("drops the event, and the key, when nothing else was in it", () => {
		const added = withRequestScript({ info: { name: "Demo" } }, { secrets: [] }) as Record<string, unknown>;
		expect(withoutRequestScript(added)).toEqual({ info: { name: "Demo" } });
	});

	it("leaves a collection without the block as it is", () => {
		const plain = {
			event: [
				{ listen: "test", script: { exec: ["x"] } },
				{ listen: "prerequest", script: { exec: ["y"] } },
			],
		};
		expect(withoutRequestScript(plain)).toEqual(plain);
		expect(withoutRequestScript({ info: {} })).toEqual({ info: {} });
	});
});

describe("convertCollection with the script", () => {
	const collection = {
		info: { name: "Demo", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
		item: [],
	};

	it("carries the script in the collection's pre-request script, no pm left", async () => {
		const { json } = await convertCollection(collection, [], { secrets: ["authToken"] });
		const doc = JSON.parse(json) as { root: { request: { script: { req: string } } } };
		expect(doc.root.request.script.req).toContain("HOLOCRON_BASE_URL");
		expect(doc.root.request.script.req).toContain('["authToken"]');
		expect(json).not.toMatch(/\bpm\./);
	});

	it("is unchanged without it", async () => {
		const { json } = await convertCollection(collection, []);
		expect(json).not.toContain("HOLOCRON_BASE_URL");
	});
});

describe("a collection script written as one string, or an event with no script", () => {
	it("keeps a string script after the block and takes the block out again", () => {
		const added = withRequestScript(
			{ event: [{ listen: "prerequest", script: { exec: "const a = 1;\nconst b = 2;" } }] },
			{ secrets: [] }
		) as { event: { script: { exec: string[] } }[] };
		expect(added.event[0]?.script.exec.slice(-2)).toEqual(["const a = 1;", "const b = 2;"]);
		const back = withoutRequestScript(added as unknown as Record<string, unknown>) as {
			event: { script: { exec: string[] } }[];
		};
		expect(back.event[0]?.script.exec).toEqual(["const a = 1;", "const b = 2;"]);
	});

	it("reads a string script that is only the block as empty", () => {
		const block = requestScript({ secrets: [] }).join("\n");
		expect(withoutRequestScript({ event: [{ listen: "prerequest", script: { exec: block } }] })).toEqual({});
	});

	it("adds the block to a pre-request event that has no script, and leaves one with none alone on the way out", () => {
		const added = withRequestScript({ event: [{ listen: "prerequest" }] }, { secrets: [] }) as {
			event: { script: { exec: string[] } }[];
		};
		expect(added.event[0]?.script.exec[0]).toBe(SCRIPT_BEGIN);
		const bare = { event: [{ listen: "prerequest" }] };
		expect(withoutRequestScript(bare)).toEqual(bare);
	});
});
