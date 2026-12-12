import * as str from "@theholocron/string-utils";

import type { IConfiguration } from "./configuration";

/**
 * A configuration with the application's `slug` (kebab case, from `slug` or `id`) and `title` (from `name`, in title
 * case) filled in.
 *
 * @param conf - The configuration as the application declares it.
 * @returns A new configuration; `conf` is not changed.
 */
export function normalizeConfiguration(conf: IConfiguration): IConfiguration {
	return {
		...conf,
		application: {
			...conf.application,
			slug: str.toKebabCase(conf.application.slug || conf.application.id),
			title: conf.application.title ?? str.toTitleCase(conf.application.name),
		},
	};
}
