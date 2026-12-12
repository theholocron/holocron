import * as React from "react";

import { type ApplicationConf } from "../configuration/index";
import { useEnvironment } from "../environment/index";
import { useStorage } from "../storage/index";

/**
 * Records the application and the environment it runs in, in the session store. It needs the environment and storage
 * providers above it.
 *
 * @param application - The application to record.
 */
export function useRecordApplication(application: ApplicationConf) {
	const environment = useEnvironment();
	const storage = useStorage();

	React.useEffect(() => {
		storage.sendTo("application", application);
		storage.sendTo("environment", environment);
	}, [storage, application, environment]);
}
