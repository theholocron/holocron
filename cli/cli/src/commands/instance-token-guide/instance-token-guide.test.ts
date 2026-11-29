import { describe, expect, it } from "vitest";

import type { PluginToken } from "../auth/index.js";
import { instanceTokenGuide } from "./instance-token-guide.js";

const BOT: PluginToken = {
	envName: "HOLOCRON_DISCORD_BOT_TOKEN",
	vendorEnvName: "DISCORD_BOT_TOKEN",
	keyringKey: "discord.bot",
	page: "https://discord.com/developers/applications",
	expect: {
		permissions: {
			prod: { "Manage Channels": "required", Administrator: "absent" },
			dev: { "Manage Channels": "required" },
		},
	},
};

describe("instanceTokenGuide", () => {
	it("gives the page and the permissions of the layer's own declaration", () => {
		const own: PluginToken = {
			...BOT,
			expect: {
				permissions: { preview: { "Send Messages": "required" }, prod: { "Manage Channels": "required" } },
			},
		};
		expect(instanceTokenGuide(["HOLOCRON_DISCORD_BOT_TOKEN"], [own], "preview")).toEqual([
			{
				name: "HOLOCRON_DISCORD_BOT_TOKEN",
				declared: true,
				page: "https://discord.com/developers/applications",
				required: ["Send Messages"],
				absent: [],
				from: "preview",
			},
		]);
	});

	it("reads prod's declaration for a layer the token has no rules for, and says so", () => {
		expect(instanceTokenGuide(["HOLOCRON_DISCORD_BOT_TOKEN"], [BOT], "preview")).toEqual([
			{
				name: "HOLOCRON_DISCORD_BOT_TOKEN",
				declared: true,
				page: "https://discord.com/developers/applications",
				required: ["Manage Channels"],
				absent: ["Administrator"],
				from: "prod",
			},
		]);
	});

	it("finds a token by the vendor's own variable name too", () => {
		expect(instanceTokenGuide(["DISCORD_BOT_TOKEN"], [BOT], "preview")[0]?.declared).toBe(true);
	});

	it("lists a declared token with no rules for the layer or for prod, without inventing any", () => {
		const bare: PluginToken = {
			envName: "SOME_TOKEN",
			keyringKey: "x",
			expect: { permissions: { dev: { a: "required" } } },
		};
		expect(instanceTokenGuide(["SOME_TOKEN"], [bare], "preview")).toEqual([
			{ name: "SOME_TOKEN", declared: true, required: [], absent: [] },
		]);
	});

	it("lists a declared token with no expectations and no page as just declared", () => {
		const plain: PluginToken = { envName: "PLAIN_TOKEN", keyringKey: "y" };
		expect(instanceTokenGuide(["PLAIN_TOKEN"], [plain], "preview")).toEqual([
			{ name: "PLAIN_TOKEN", declared: true, required: [], absent: [] },
		]);
	});

	it("lists a name no plugin declares with nothing more", () => {
		expect(instanceTokenGuide(["MYSTERY"], [BOT], "preview")).toEqual([
			{ name: "MYSTERY", declared: false, required: [], absent: [] },
		]);
	});

	it("keeps the order of the names it is given", () => {
		const names = instanceTokenGuide(["B", "HOLOCRON_DISCORD_BOT_TOKEN", "A"], [BOT], "preview").map(
			(guide) => guide.name
		);
		expect(names).toEqual(["B", "HOLOCRON_DISCORD_BOT_TOKEN", "A"]);
	});
});
