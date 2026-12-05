import Conf, { type Schema } from "conf";

import pkg from "../../../package.json" with { type: "json" };
import { preferences, type PreferencesSchema } from "./preferences.conf";

interface ConfigSchema {
	name: string;
	preferences: PreferencesSchema;
}

const schema: Schema<ConfigSchema> = {
	name: {
		default: "cli-template",
		type: "string",
	},
	preferences: {
		type: "object",
		// Without this the nested defaults (preferences.logs, ...) are never filled in on a first run.
		default: {},
		properties: preferences,
	},
};

export const config = new Conf({
	projectName: pkg.name,
	projectVersion: pkg.version,
	schema,
});
