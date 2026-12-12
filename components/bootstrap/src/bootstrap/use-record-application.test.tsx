import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Environment from "../environment/index";
import Storage, { useStorage } from "../storage/index";
import { useRecordApplication } from "./use-record-application";

const application = { id: "my-app", name: "My App" };

describe("useRecordApplication", () => {
	it("records the application and environment in the store", () => {
		const { result } = renderHook(
			() => {
				useRecordApplication(application);
				return useStorage();
			},
			{
				wrapper: ({ children }) => (
					<Environment.Provider>
						<Storage.Provider conf={application}>{children}</Storage.Provider>
					</Environment.Provider>
				),
			}
		);

		expect(result.current.getFrom("application")).toEqual(application);
		expect(result.current.getFrom("environment")).toBeTruthy();
	});
});
