import { describe, expect, it } from "vitest";

import { appInstance } from "./app-instance.js";

const preview = { project: "sentinel-preview", domain: "sentinel-preview.example" };

describe("appInstance", () => {
	it("sends production to the project named like the app, as its production target", () => {
		expect(appInstance("sentinel", { domain: "sentinel.example" }, "production")).toEqual({
			project: "sentinel",
			domain: "sentinel.example",
			production: true,
			omitCrons: false,
		});
	});

	it("leaves the domain out when the config names none", () => {
		expect(appInstance("sentinel", {}, "production")).toEqual({
			project: "sentinel",
			production: true,
			omitCrons: false,
		});
	});

	it("sends preview to the instance the app declares: its project and domain, its own production, no crons", () => {
		expect(appInstance("sentinel", { domain: "sentinel.example", instances: { preview } }, "preview")).toEqual({
			project: "sentinel-preview",
			domain: "sentinel-preview.example",
			production: true,
			omitCrons: true,
		});
	});

	it("keeps today's meaning of preview, a Vercel preview deployment of the one project, with no instance declared", () => {
		expect(appInstance("sentinel", { domain: "sentinel.example" }, "preview")).toEqual({
			project: "sentinel",
			domain: "sentinel.example",
			production: false,
			omitCrons: false,
		});
		expect(appInstance("sentinel", { instances: {} }, "preview").production).toBe(false);
	});

	describe("the crons option: which instance runs them", () => {
		const options = (crons: unknown) => ({ crons, instances: { preview } });

		it("keeps the crons in the preview payload and leaves them out of production's when preview runs them", () => {
			expect(appInstance("sentinel", options("preview"), "preview")).toMatchObject({ omitCrons: false });
			expect(appInstance("sentinel", options("preview"), "production")).toMatchObject({
				project: "sentinel",
				production: true,
				omitCrons: true,
			});
		});

		it("is production by default and when named, so preview leaves them out and production keeps them", () => {
			for (const crons of [undefined, "production"]) {
				expect(appInstance("sentinel", options(crons), "preview").omitCrons).toBe(true);
				expect(appInstance("sentinel", options(crons), "production").omitCrons).toBe(false);
			}
		});

		it("refuses a value that is neither instance", () => {
			expect(() => appInstance("sentinel", options("both"), "production")).toThrow(
				/"production" or "preview", got "both"/
			);
		});

		it("refuses preview running the crons when no preview instance is declared", () => {
			expect(() => appInstance("sentinel", { crons: "preview" }, "production")).toThrow(
				/needs `instances.preview`/
			);
		});

		it("never drops the crons of an app that declares no instance", () => {
			expect(appInstance("sentinel", {}, "production").omitCrons).toBe(false);
			expect(appInstance("sentinel", {}, "preview").omitCrons).toBe(false);
		});
	});

	it("does not read a preview instance for production", () => {
		expect(appInstance("sentinel", { instances: { preview } }, "production").project).toBe("sentinel");
	});

	it("leaves the instance's domain out when it names none", () => {
		expect(appInstance("sentinel", { instances: { preview: { project: "p" } } }, "preview")).toEqual({
			project: "p",
			production: true,
			omitCrons: true,
		});
	});

	it.each([null, "x", 3, {}, { project: "" }, { project: 4 }])("refuses a preview instance of %j", (value) => {
		expect(() => appInstance("sentinel", { instances: { preview: value } }, "preview")).toThrow(
			/instances\.preview/
		);
	});
});
