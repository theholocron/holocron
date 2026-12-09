import { afterEach, beforeEach, vi } from "vitest";

import { storage } from "./index.ts";

describe("Session Storage", () => {
	beforeEach(() => sessionStorage.clear());
	afterEach(() => vi.restoreAllMocks());

	describe("storage.session.create", () => {
		test("default namespace", () => {
			const vault = storage.session.create();

			vault.registerApp("myApp");
			const data = vault.getAll();

			expect(Object.keys(data)[0]).toBe("@theholocron");
		});

		test("custom namespace", () => {
			const vault = storage.session.create("mockNamespace");

			vault.registerApp("myApp");
			const data = vault.getAll();

			expect(Object.keys(data)[0]).toBe("@mockNamespace");
		});
	});

	describe("sendTo", () => {
		test("throws an error if nothing is registered when sending data", () => {
			const vault = storage.session.create("mockapp");

			expect(() => {
				vault.sendTo("name", "myApp");
			}).toThrow("Nothing is currently registered!");
		});

		test.each(["__proto__", "constructor", "prototype"])(
			"refuses a key that would reach the prototype: %s",
			(reserved) => {
				const vault = storage.session.create("mockapp");
				vault.registerApp("myApp");

				expect(() => vault.sendTo(`${reserved}.polluted`, true)).toThrow(`reserved key "${reserved}"`);
				expect(() => vault.sendTo(`a.${reserved}`, true)).toThrow(`reserved key "${reserved}"`);
				expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
			}
		);

		test("send data to the vault", () => {
			const vault = storage.session.create("mockapp");

			const appName = "myApp";
			vault.registerApp(appName);

			const name = "appName";
			const amount = 1000;

			vault.sendTo(name, appName);
			vault.sendTo("amount", amount);
			vault.sendTo("foo.bar", "baz");

			const retrievedName = vault.getFrom(name);
			const retrievedAmount = vault.getFrom("amount");
			const retrievedNested = vault.getFrom("foo.bar");

			expect(retrievedName).toBe(appName);
			expect(retrievedAmount).toBe(amount);
			expect(retrievedNested).toBe("baz");
		});
	});

	describe("getAll", () => {
		test("throws an error if nothing is registered when getting all data", () => {
			const vault = storage.session.create("mockapp");

			expect(() => {
				vault.getAll();
			}).toThrow("Nothing is currently registered!");
		});

		test("get all data", () => {
			const vault = storage.session.create("mockapp");

			const appName = "myApp";
			vault.registerApp(appName);

			const name = "appName";
			const amount = 1000;

			vault.sendTo(name, appName);
			vault.sendTo("amount", amount);

			const retrievedAllStorage = vault.getAll();
			expect(retrievedAllStorage).toEqual({
				"@mockapp": {
					myApp: {
						appName,
						amount,
					},
				},
			});
		});
	});

	describe("inherited properties are not part of the store", () => {
		test("getFrom and removeFrom look at the store's own keys only", () => {
			const vault = storage.session.create("mockapp");
			vault.registerApp("myApp");

			expect(vault.getFrom("toString")).toBeNull();
			expect(vault.getFrom("a.constructor")).toBeNull();
			expect(() => vault.removeFrom("toString")).not.toThrow();
			expect(() => vault.removeFrom("x.toString")).not.toThrow();
		});
	});

	describe("getFrom", () => {
		const vault = storage.session.create("mockapp");

		test("throw an error if nothing is registered when getting data", () => {
			const vault = storage.session.create("mockapp");

			expect(() => {
				vault.getFrom("name");
			}).toThrow("Nothing is currently registered!");
		});

		const appName = "myApp";
		vault.registerApp(appName);

		const name = "appName";
		const amount = 1000;

		vault.sendTo(name, appName);
		vault.sendTo("amount", amount);
		vault.sendTo("foo.bar", "baz");

		test("get data by key", () => {
			const retrievedName = vault.getFrom(name);
			const retrievedAmount = vault.getFrom("amount");
			const retrievedNested = vault.getFrom("foo.bar");

			expect(retrievedName).toBe(appName);
			expect(retrievedAmount).toBe(amount);
			expect(retrievedNested).toBe("baz");
		});
	});

	describe("removeFrom", () => {
		test("throws an error if is nothing registered when removing data", () => {
			const vault = storage.session.create("mockapp");

			expect(() => {
				vault.removeFrom("name");
			}).toThrow("Nothing is currently registered!");
		});

		test("removes data from app storage", () => {
			const vault = storage.session.create("mockapp");
			const appName = "myApp";
			vault.registerApp(appName);

			vault.sendTo("name", "myApp");
			vault.sendTo("amount", 1000);

			vault.removeFrom("name");
			const retrievedName = vault.getFrom("name");
			const retrievedAmount = vault.getFrom("amount");

			expect(retrievedName).toBeNull();
			expect(retrievedAmount).toBe(1000);
		});

		test("removes nested data from app storage", () => {
			const vault = storage.session.create("mockapp");
			vault.registerApp("myApp");

			vault.sendTo("foo.bar", "baz");
			vault.removeFrom("foo.bar");

			expect(vault.getFrom("foo.bar")).toBeNull();
		});
	});

	describe("clear", () => {
		test("clears the storage", () => {
			const vault = storage.session.create("mockapp");
			const appName = "myApp";
			vault.registerApp(appName);

			vault.sendTo("name", "myApp");
			vault.sendTo("amount", 1000);

			vault.clear();

			const retrievedName = vault.getFrom("name");
			const retrievedAmount = vault.getFrom("amount");

			expect(retrievedName).toBeNull();
			expect(retrievedAmount).toBeNull();
		});
	});

	describe("sessionStorage persistence", () => {
		test("sendTo persists data to sessionStorage", () => {
			const vault = storage.session.create("persist");
			vault.registerApp("app");
			vault.sendTo("key", "value");

			const raw = sessionStorage.getItem("@persist");
			expect(raw).not.toBeNull();
			const parsed = JSON.parse(raw!);
			expect(parsed["@persist"]["app"]["key"]).toBe("value");
		});

		test("getFrom reads data written to sessionStorage by another instance", () => {
			const writer = storage.session.create("shared");
			writer.registerApp("app");
			writer.sendTo("token", "abc123");

			const reader = storage.session.create("shared");
			reader.registerApp("app");
			const value = reader.getFrom("token");

			expect(value).toBe("abc123");
		});

		describe("a write keeps what sessionStorage already holds (a reload)", () => {
			test("sendTo of another key keeps the key stored before the reload", () => {
				const before = storage.session.create("reload");
				before.registerApp("app");
				before.sendTo("location", { city: "Boston" });

				// A reload: a new store on the same namespace, nothing read yet.
				const after = storage.session.create("reload");
				after.registerApp("app");
				after.sendTo("theme", "dark");

				const parsed = JSON.parse(sessionStorage.getItem("@reload")!);
				expect(parsed["@reload"]["app"]).toEqual({ location: { city: "Boston" }, theme: "dark" });
				expect(after.getFrom("location")).toEqual({ city: "Boston" });
			});

			test("two apps in one namespace keep each other's data", () => {
				const first = storage.session.create("apps");
				first.registerApp("one");
				first.sendTo("a", 1);

				const second = storage.session.create("apps");
				second.registerApp("two");
				second.sendTo("b", 2);

				const parsed = JSON.parse(sessionStorage.getItem("@apps")!);
				expect(parsed["@apps"]).toEqual({ one: { a: 1 }, two: { b: 2 } });
			});

			test("a nested key written before the reload survives a write beside it", () => {
				const before = storage.session.create("deep");
				before.registerApp("app");
				before.sendTo("user.name", "Alice");

				const after = storage.session.create("deep");
				after.registerApp("app");
				after.sendTo("user.email", "alice@test.com");

				const parsed = JSON.parse(sessionStorage.getItem("@deep")!);
				expect(parsed["@deep"]["app"]["user"]).toEqual({ name: "Alice", email: "alice@test.com" });
			});

			test("what this page writes wins over the stored value for the same key", () => {
				const before = storage.session.create("wins");
				before.registerApp("app");
				before.sendTo("k", "old");

				const after = storage.session.create("wins");
				after.registerApp("app");
				after.sendTo("k", "new");

				expect(JSON.parse(sessionStorage.getItem("@wins")!)["@wins"]["app"]["k"]).toBe("new");
			});

			test("removeFrom keeps the other stored keys after a reload", () => {
				const before = storage.session.create("rmreload");
				before.registerApp("app");
				before.sendTo("a", 1);
				before.sendTo("b", 2);

				const after = storage.session.create("rmreload");
				after.registerApp("app");
				after.removeFrom("a");

				expect(JSON.parse(sessionStorage.getItem("@rmreload")!)["@rmreload"]["app"]).toEqual({ b: 2 });
			});

			test("a stored __proto__ key is not merged into the store", () => {
				sessionStorage.setItem("@evil", '{"@evil":{"app":{"__proto__":{"polluted":true},"ok":1}}}');
				const vault = storage.session.create("evil");
				vault.registerApp("app");
				vault.sendTo("k", "v");

				expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
				expect(vault.getFrom("ok")).toBe(1);
			});

			test("stored data that is not an object is ignored and the write still lands", () => {
				sessionStorage.setItem("@junk", "[1,2]");
				const vault = storage.session.create("junk");
				vault.registerApp("app");
				vault.sendTo("k", "v");

				expect(JSON.parse(sessionStorage.getItem("@junk")!)["@junk"]["app"]).toEqual({ k: "v" });
			});

			test("stored data that does not parse is logged and the write still lands", () => {
				const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
				sessionStorage.setItem("@bad", "{not json");
				const vault = storage.session.create("bad");
				vault.registerApp("app");
				vault.sendTo("k", "v");

				expect(errorSpy).toHaveBeenCalledWith("Failed to read data in sessionStorage", expect.any(SyntaxError));
				expect(JSON.parse(sessionStorage.getItem("@bad")!)["@bad"]["app"]).toEqual({ k: "v" });
			});
		});

		test("removeFrom updates sessionStorage", () => {
			const vault = storage.session.create("rem");
			vault.registerApp("app");
			vault.sendTo("a", 1);
			vault.sendTo("b", 2);
			vault.removeFrom("a");

			const raw = sessionStorage.getItem("@rem");
			const parsed = JSON.parse(raw!);
			expect(parsed["@rem"]["app"]["a"]).toBeUndefined();
			expect(parsed["@rem"]["app"]["b"]).toBe(2);
		});

		test("clear removes the namespace key from sessionStorage", () => {
			const vault = storage.session.create("clr");
			vault.registerApp("app");
			vault.sendTo("x", 42);
			vault.clear();

			expect(sessionStorage.getItem("@clr")).toBeNull();
		});

		test("sendTo logs error when sessionStorage.setItem throws", () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(sessionStorage, "setItem").mockImplementation(() => {
				throw new DOMException("QuotaExceededError");
			});

			const vault = storage.session.create("err");
			vault.registerApp("app");
			vault.sendTo("k", "v");

			expect(errorSpy).toHaveBeenCalledWith("Failed to store data in sessionStorage", expect.any(DOMException));
		});

		test("getFrom logs error when sessionStorage.getItem throws", () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(sessionStorage, "getItem").mockImplementation(() => {
				throw new DOMException("SecurityError");
			});

			const vault = storage.session.create("err2");
			vault.registerApp("app");
			vault.sendTo("k", "v");
			errorSpy.mockClear();

			vault.getFrom("k");
			expect(errorSpy).toHaveBeenCalledWith("Failed to read data in sessionStorage", expect.any(DOMException));
		});

		test("removeFrom logs error when sessionStorage.setItem throws", () => {
			const vault = storage.session.create("err3");
			vault.registerApp("app");
			vault.sendTo("k", "v");

			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(sessionStorage, "setItem").mockImplementation(() => {
				throw new DOMException("QuotaExceededError");
			});

			vault.removeFrom("k");
			expect(errorSpy).toHaveBeenCalledWith(
				"Failed to remove data from sessionStorage",
				expect.any(DOMException)
			);
		});

		test("clear logs error when sessionStorage.removeItem throws", () => {
			const vault = storage.session.create("err4");
			vault.registerApp("app");
			vault.sendTo("k", "v");

			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(sessionStorage, "removeItem").mockImplementation(() => {
				throw new DOMException("SecurityError");
			});

			vault.clear();
			expect(errorSpy).toHaveBeenCalledWith("Failed to clear sessionStorage", expect.any(DOMException));
		});

		test("removeFrom does nothing when nested key path does not exist", () => {
			const vault = storage.session.create("nokey");
			vault.registerApp("app");
			vault.sendTo("a", 1);

			expect(() => vault.removeFrom("missing.nested")).not.toThrow();
			expect(vault.getFrom("a")).toBe(1);
		});
	});

	describe("nested keys and missing paths", () => {
		test("sendTo reuses an intermediate object that already exists", () => {
			const vault = storage.session.create("nested");
			vault.registerApp("app");

			vault.sendTo("a.b", 1);
			vault.sendTo("a.c", 2);

			expect(vault.getFrom("a")).toEqual({ b: 1, c: 2 });
		});

		test("removeFrom leaves everything alone when the last key does not exist", () => {
			const setItem = vi.spyOn(Storage.prototype, "setItem");
			const vault = storage.session.create("rm-missing");
			vault.registerApp("app");
			vault.sendTo("a.b", 1);
			setItem.mockClear();

			vault.removeFrom("a.nope");

			expect(vault.getFrom("a")).toEqual({ b: 1 });
			expect(setItem).not.toHaveBeenCalled();
		});

		test("removeFrom ignores a path whose middle does not exist", () => {
			const vault = storage.session.create("rm-middle");
			vault.registerApp("app");
			vault.sendTo("a", 1);

			expect(() => vault.removeFrom("x.y.z")).not.toThrow();
			expect(vault.getFrom("a")).toBe(1);
		});

		test("the default logger prints just the message when the thrown value is undefined", () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(sessionStorage, "setItem").mockImplementation(() => {
				throw undefined;
			});

			const vault = storage.session.create("undef");
			vault.registerApp("app");
			vault.sendTo("k", "v");

			expect(errorSpy).toHaveBeenCalledWith("Failed to store data in sessionStorage");
		});
	});

	describe("without sessionStorage", () => {
		afterEach(() => {
			vi.unstubAllGlobals();
			vi.resetModules();
		});

		test("keeps everything in memory and never touches the browser", async () => {
			const setItem = vi.spyOn(Storage.prototype, "setItem");
			const removeItem = vi.spyOn(Storage.prototype, "removeItem");
			vi.stubGlobal("window", undefined);
			vi.resetModules();
			const { storage: bare } = await import("./index.ts");

			const vault = bare.session.create("memory");
			vault.registerApp("app");
			vault.sendTo("a.b", 1);
			vault.sendTo("a.c", 2);
			vault.removeFrom("a.b");
			vault.removeFrom("a.nope");
			const read = vault.getFrom("a");
			vault.clear();

			expect(read).toEqual({ c: 2 });
			expect(vault.getAll()).toEqual({});
			expect(setItem).not.toHaveBeenCalled();
			expect(removeItem).not.toHaveBeenCalled();
		});
	});
});
