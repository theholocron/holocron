import { mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import type { AppleApp } from "./apple-app.js";
import { SECRET_KEY_TEXT } from "./asc.testing.js";
import { nextBuildNumber } from "./build-number.js";
import { KEY_NAMES, resolveCredentials } from "./credentials.js";
import { createContext } from "./index.js";
import { authArgs, withPrivateKey } from "./key-file.js";
import { fakeMachine } from "./machine.testing.js";
import { archiveArgs, exportArchiveArgs, exportOptionsPlist, marketingVersion, xcodebuildArgs } from "./xcodebuild.js";

const app: AppleApp = {
	name: "ios",
	dir: "/repo/apps/ios",
	repoRoot: "/repo",
	platform: "ios",
	container: { kind: "workspace", path: "My App.xcworkspace" },
	scheme: "Example",
	bundleId: "com.example.app",
	requires: [],
};

describe("nextBuildNumber", () => {
	it("is 1 when Apple has none, and counts on from the last dotted part", () => {
		expect(nextBuildNumber(undefined)).toBe("1");
		expect(nextBuildNumber("41")).toBe("42");
		expect(nextBuildNumber("9")).toBe("10");
		expect(nextBuildNumber("1.2.9")).toBe("1.2.10");
	});

	it("says it cannot when the last part is not a number, rather than guess", () => {
		expect(nextBuildNumber("beta")).toBeUndefined();
		expect(nextBuildNumber("1.2.x")).toBeUndefined();
		expect(nextBuildNumber("")).toBeUndefined();
	});
});

describe("resolveCredentials", () => {
	const env = {
		HOLOCRON_APP_STORE_CONNECT_KEY_ID: "ABC1234567",
		HOLOCRON_APP_STORE_CONNECT_ISSUER_ID: "00000000-0000-4000-8000-000000000000",
		HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY: SECRET_KEY_TEXT,
	};

	it("reads the three values as HOLOCRON_<NAME>, and the bare names as the fallback", () => {
		expect(resolveCredentials(env)).toEqual({
			ok: true,
			credentials: {
				keyId: "ABC1234567",
				issuerId: "00000000-0000-4000-8000-000000000000",
				privateKey: SECRET_KEY_TEXT,
			},
		});
		expect(
			resolveCredentials({
				[KEY_NAMES.keyId]: "K",
				[KEY_NAMES.issuerId]: "I",
				[KEY_NAMES.privateKey]: "P",
			})
		).toEqual({ ok: true, credentials: { keyId: "K", issuerId: "I", privateKey: "P" } });
	});

	it("normalizes escaped CRLF before handing the key to the API", () => {
		expect(
			resolveCredentials({ ...env, HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY: "BEGIN\\r\\nBODY\\r\\nEND" })
		).toEqual({
			ok: true,
			credentials: {
				keyId: env.HOLOCRON_APP_STORE_CONNECT_KEY_ID,
				issuerId: env.HOLOCRON_APP_STORE_CONNECT_ISSUER_ID,
				privateKey: "BEGIN\nBODY\nEND",
			},
		});
	});

	it("names what is missing and never a value", () => {
		const answer = resolveCredentials({ HOLOCRON_APP_STORE_CONNECT_KEY_ID: "ABC1234567" });
		expect(answer).toEqual({
			ok: false,
			missing: ["HOLOCRON_APP_STORE_CONNECT_ISSUER_ID", "HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY"],
		});
		expect(JSON.stringify(answer)).not.toContain("ABC1234567");
		expect(resolveCredentials({})).toMatchObject({ ok: false });
	});
});

describe("authArgs", () => {
	it("hands Xcode the key's path and ids, never the key", () => {
		expect(authArgs({ keyId: "K", issuerId: "I" }, "/tmp/k/AuthKey.p8")).toEqual([
			"-authenticationKeyPath",
			"/tmp/k/AuthKey.p8",
			"-authenticationKeyID",
			"K",
			"-authenticationKeyIssuerID",
			"I",
		]);
	});
});

describe("withPrivateKey", () => {
	it("writes the key to a private folder for the run only, and removes the folder after, also when the run throws", async () => {
		const m = fakeMachine();
		const seen = await withPrivateKey(m.ctx, "KEY", async (folder, keyPath) => {
			expect(m.written).toEqual([{ path: keyPath, text: "KEY" }]);
			return [folder, keyPath];
		});
		expect(seen).toEqual(["/tmp/holocron-apple-test", "/tmp/holocron-apple-test/AuthKey.p8"]);
		expect(m.files).toEqual(["mkdtemp holocron-apple-key-", "remove /tmp/holocron-apple-test"]);
		const broken = fakeMachine();
		await expect(
			withPrivateKey(broken.ctx, "KEY", async () => {
				throw new Error("archive failed");
			})
		).rejects.toThrow("archive failed");
		expect(broken.files).toContain("remove /tmp/holocron-apple-test");
	});

	it("writes real newlines to the key file when CI provided escaped ones", async () => {
		const m = fakeMachine();
		await withPrivateKey(m.ctx, "BEGIN\\nBODY\\nEND", async (_folder, keyPath) => {
			expect(m.written).toEqual([{ path: keyPath, text: "BEGIN\nBODY\nEND" }]);
		});
		expect(m.files).toContain("remove /tmp/holocron-apple-test");
	});

	it("removes the folder at once when the process is told to stop, and stops listening afterwards", async () => {
		const m = fakeMachine();
		let handler: (() => void) | undefined;
		const stopListening = vi.fn();
		const ctx = { ...m.ctx, asc: { ...m.ctx.asc, onStop: (h: () => void) => ((handler = h), stopListening) } };
		await withPrivateKey(ctx, "KEY", async () => {
			handler?.();
			expect(m.stops).toEqual(["/tmp/holocron-apple-test"]);
		});
		expect(stopListening).toHaveBeenCalledOnce();
	});
});

describe("archive and export", () => {
	const auth = authArgs({ keyId: "K", issuerId: "I" }, "/tmp/k/AuthKey.p8");

	it("archives for the platform's devices with the build number as a build setting", () => {
		expect(archiveArgs(app, "generic/platform=iOS", "/c/Example.xcarchive", "/c/dd", "42", auth)).toEqual([
			"archive",
			"-workspace",
			"My App.xcworkspace",
			"-scheme",
			"Example",
			"-destination",
			"generic/platform=iOS",
			"-archivePath",
			"/c/Example.xcarchive",
			"-derivedDataPath",
			"/c/dd",
			"-allowProvisioningUpdates",
			...auth,
			"CURRENT_PROJECT_VERSION=42",
		]);
	});

	it("uses the configured Developer Team ID for archive and export, leaving unsigned builds alone", () => {
		const configured = { ...app, developerTeamId: "ABC1234567" };
		const args = archiveArgs(configured, "generic/platform=iOS", "/c/Example.xcarchive", "/c/dd", "42", auth);
		expect(args).toContain("DEVELOPMENT_TEAM=ABC1234567");
		expect(args).toContain("CODE_SIGN_STYLE=Automatic");
		for (const target of ["preview", "production"] as const) {
			expect(exportOptionsPlist(target, configured.developerTeamId)).toContain(
				"<key>teamID</key>\n\t<string>ABC1234567</string>"
			);
		}
		expect(xcodebuildArgs(configured, "test", "platform=iOS Simulator", "/c/dd")).not.toContain(
			"DEVELOPMENT_TEAM=ABC1234567"
		);
		expect(xcodebuildArgs(configured, "build", "platform=iOS Simulator", "/c/dd")).toContain(
			"CODE_SIGNING_ALLOWED=NO"
		);
	});

	it("uses the custom build-number alias and applies preview settings only to preview", () => {
		const custom = {
			...app,
			release: {
				buildNumberSetting: "RANDO_BUILD_NUMBER",
				previewBuildSettings: { RANDO_APP_ICON: "AppIconBeta" },
			},
		};
		for (const target of ["preview", "production"] as const) {
			const args = archiveArgs(
				custom,
				"generic/platform=iOS",
				"/c/Example.xcarchive",
				"/c/dd",
				"42",
				auth,
				target
			);
			expect(args).toContain("RANDO_BUILD_NUMBER=42");
			expect(args).not.toContain("CURRENT_PROJECT_VERSION=42");
			expect(args.includes("RANDO_APP_ICON=AppIconBeta")).toBe(target === "preview");
		}
	});

	it("exports with the options file and the key", () => {
		expect(exportArchiveArgs("/c/Example.xcarchive", "/t/ExportOptions.plist", "/c/Export", auth)).toEqual([
			"-exportArchive",
			"-archivePath",
			"/c/Example.xcarchive",
			"-exportOptionsPlist",
			"/t/ExportOptions.plist",
			"-exportPath",
			"/c/Export",
			"-allowProvisioningUpdates",
			...auth,
		]);
	});

	it("writes upload options for internal TestFlight without a managed build number", () => {
		const plist = exportOptionsPlist("preview");
		expect(plist).toContain("<key>destination</key>\n\t<string>upload</string>");
		expect(plist).toContain("<key>method</key>\n\t<string>app-store-connect</string>");
		expect(plist).not.toContain("teamID");
		expect(plist).toContain("<key>testFlightInternalTestingOnly</key>\n\t<true/>");
		expect(plist).toContain("<key>manageAppVersionAndBuildNumber</key>\n\t<false/>");
	});

	it("preserves the build number and leaves a production archive eligible for the App Store", () => {
		const plist = exportOptionsPlist("production");
		expect(plist).toContain("<key>destination</key>\n\t<string>upload</string>");
		expect(plist).toContain("<key>manageAppVersionAndBuildNumber</key>\n\t<false/>");
		expect(plist).not.toContain("testFlightInternalTestingOnly");
	});
});

describe("marketingVersion", () => {
	const settings = (entries: unknown[]) => JSON.stringify(entries.map((buildSettings) => ({ buildSettings })));

	it("reads the version of the target with the app's bundle ID, else the first", () => {
		const json = settings([
			{ PRODUCT_BUNDLE_IDENTIFIER: "com.example.helper", MARKETING_VERSION: "9.9" },
			{ PRODUCT_BUNDLE_IDENTIFIER: "com.example.app", MARKETING_VERSION: "1.2.0" },
		]);
		expect(marketingVersion(json, "com.example.app")).toBe("1.2.0");
		expect(marketingVersion(settings([{ MARKETING_VERSION: "3.0" }]), "com.example.app")).toBe("3.0");
	});

	it("requires exactly one matching bundle target in strict release mode", () => {
		const target = { PRODUCT_BUNDLE_IDENTIFIER: "com.example.app", MARKETING_VERSION: "1.2.0" };
		expect(marketingVersion(settings([target]), "com.example.app", true)).toBe("1.2.0");
		expect(marketingVersion(settings([target, target]), "com.example.app", true)).toBeUndefined();
		expect(marketingVersion(settings([target]), "com.other.app", true)).toBeUndefined();
	});

	it("finds none in text that is not that, or with no version", () => {
		expect(marketingVersion("not json", "x")).toBeUndefined();
		expect(marketingVersion("{}", "x")).toBeUndefined();
		expect(marketingVersion("[]", "x")).toBeUndefined();
		expect(marketingVersion(JSON.stringify([null, 3]), "x")).toBeUndefined();
		expect(marketingVersion(settings([{ MARKETING_VERSION: "" }]), "x")).toBeUndefined();
		expect(marketingVersion(settings([{ MARKETING_VERSION: 3 }]), "x")).toBeUndefined();
	});
});

describe("the real machine", () => {
	it("writes a key only its owner can read, in a folder only its owner can enter, and removes it at once on request", async () => {
		const { files } = createContext();
		const folder = await files.makeTempDir("holocron-apple-test-");
		const key = join(folder, "AuthKey.p8");
		await files.writePrivate(key, "KEY TEXT");
		expect((await stat(key)).mode & 0o777).toBe(0o600);
		expect((await stat(folder)).mode & 0o777).toBe(0o700);
		expect(await files.read(key)).toBe("KEY TEXT");
		files.removeNow(folder);
		await expect(stat(folder)).rejects.toThrow();
		await files.remove(folder);
	});

	it("renames and removes files", async () => {
		const { files } = createContext();
		const folder = await mkdtemp(join(tmpdir(), "holocron-apple-test-"));
		await writeFile(join(folder, "a"), "x");
		await files.rename(join(folder, "a"), join(folder, "b"));
		expect(await readFile(join(folder, "b"), "utf8")).toBe("x");
		await files.remove(folder);
		await expect(stat(folder)).rejects.toThrow();
	});

	it("reads no key unless it is set, waits, tells the time, and makes the client only when asked", async () => {
		const { asc } = createContext();
		expect(typeof asc.now()).toBe("number");
		await asc.sleep(1);
		const client = await asc.client({ keyId: "K", issuerId: "I", privateKey: "not a real key" });
		expect(Object.keys(client)).toContain("builds");
		expect(asc.processingTimeoutMs).toBe(30 * 60_000);
		expect(asc.pollIntervalMs).toBe(30_000);
	});

	it("listens for a stop only while a release runs, and leaves no listener behind", () => {
		const { asc } = createContext();
		const before = ["SIGINT", "SIGTERM", "SIGHUP"].map((signal) => process.listenerCount(signal));
		const stop = asc.onStop(() => {});
		expect(["SIGINT", "SIGTERM", "SIGHUP"].map((signal) => process.listenerCount(signal))).toEqual(
			before.map((n) => n + 1)
		);
		stop();
		expect(["SIGINT", "SIGTERM", "SIGHUP"].map((signal) => process.listenerCount(signal))).toEqual(before);
	});
});
