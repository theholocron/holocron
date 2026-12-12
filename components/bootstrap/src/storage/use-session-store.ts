import { storage, type TSessionStorage } from "@theholocron/storage-utils";
import * as React from "react";

import { type ApplicationConf } from "../configuration/index";

/**
 * A session store for the application, holding `application.name` and `build.version` (`0.0.0` without a version).
 *
 * @param conf - The application the store belongs to.
 * @returns The store; a new one only when the id, name or version changes.
 */
export function useSessionStore(conf: ApplicationConf): TSessionStorage {
	return React.useMemo(() => {
		const vault = storage.session.create();

		vault.registerApp(conf.id);
		vault.sendTo("application.name", conf.name);
		vault.sendTo("build.version", conf.version ?? "0.0.0");

		return vault;
	}, [conf.id, conf.name, conf.version]);
}
