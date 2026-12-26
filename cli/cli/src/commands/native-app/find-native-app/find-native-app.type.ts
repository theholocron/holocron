import type { NativeApp } from "../../../plugin/index.js";

/** An app of the repository that the `native` provider builds. */
export interface NativeAppMatch {
	/** The app, as the provider is told about it. */
	app: NativeApp;
	/** The `native` provider's name, which is also the `kind` the app declares and the key of its config block. */
	provider: string;
}
