import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createCircleciClient } from "../rest.js";
import { CircleciSecrets } from "./secrets.js";

const target = { vcs: "circleci", owner: "org-id", repo: "project-id" };

function made(responses: Parameters<typeof stubFetch>[0], project: typeof target | undefined = target) {
	const stub = stubFetch(responses);
	const client = createCircleciClient({ token: "t", fetch: stub.fetch });
	return { calls: stub.calls, secrets: new CircleciSecrets(() => client, project) };
}

describe("CircleciSecrets", () => {
	it("lists the project's variable names only", async () => {
		const { secrets, calls } = made([{ body: { items: [{ name: "A", value: "xxxx1234" }] } }]);
		expect(await secrets.listSecrets({ kind: "repo" })).toEqual(["A"]);
		expect(calls[0]!.url).toBe("https://circleci.com/api/v2/project/circleci/org-id/project-id/envvar");
		expect(secrets.providerName).toBe("circleci");
		expect(secrets.key).toBe("secrets");
	});

	it("writes a project variable", async () => {
		const { secrets, calls } = made([{ body: { name: "A", value: "xxxx" } }]);
		await secrets.setSecret({ kind: "repo" }, "A", "value-1");
		expect(calls).toHaveLength(1);
		expect(calls[0]!.method).toBe("POST");
		expect(calls[0]!.url).toBe("https://circleci.com/api/v2/project/circleci/org-id/project-id/envvar");
		expect(calls[0]!.body).toEqual({ name: "A", value: "value-1" });
	});

	it("does not repeat the value in the error of a refused write", async () => {
		const { secrets } = made([{ status: 400, body: { message: "value-1 is bad" } }]);
		const err = await secrets.setSecret({ kind: "repo" }, "A", "value-1").catch((e: unknown) => e);
		expect((err as Error).message).toContain("400");
		expect((err as Error).message).not.toContain("value-1");
	});

	it("takes no other scope, deletes nothing and needs a project", async () => {
		const { secrets, calls } = made([]);
		const scope = { kind: "organization", name: "o" } as const;
		await expect(secrets.listSecrets(scope)).rejects.toThrow(/project environment variables only/);
		await expect(secrets.setSecret(scope, "A", "v")).rejects.toThrow(/project environment variables only/);
		await expect(secrets.deleteSecret({ kind: "repo" }, "A")).rejects.toThrow(/does not delete/);
		const none = made([], null as unknown as undefined);
		await expect(none.secrets.listSecrets({ kind: "repo" })).rejects.toThrow(/does not know which project/);
		expect(calls).toHaveLength(0);
	});
});
