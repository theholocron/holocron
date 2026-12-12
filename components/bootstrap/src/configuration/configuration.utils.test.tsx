import { describe, expect, it } from "vitest";

import { normalizeConfiguration } from "./configuration.utils";

describe("normalizeConfiguration", () => {
	it("fills in the slug and title", () => {
		const { application } = normalizeConfiguration({ application: { id: "myApp", name: "my app" } });

		expect(application).toMatchObject({ slug: "my-app", title: "My App" });
	});

	it("keeps a given title and kebab-cases a given slug", () => {
		const { application } = normalizeConfiguration({
			application: { id: "a", name: "b", slug: "My Slug", title: "kept" },
		});

		expect(application).toMatchObject({ slug: "my-slug", title: "kept" });
	});
});
