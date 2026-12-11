/** What CircleCI says about a project's dynamic configuration setting. */
export type DynamicConfigRead =
	/** It could not be asked: no plugin, token or project, or the call failed. */
	| { state: "unknown"; reason: string }
	/** The setting is on. */
	| { state: "on" }
	/** The setting is off; `enable` turns it on, and writes nothing else. */
	| { state: "off"; enable: () => Promise<void> };
