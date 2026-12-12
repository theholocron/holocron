import { type TSessionStorage } from "@theholocron/storage-utils";

import { Provider } from "./storage";

export type { StorageProps } from "./storage";
export { useStorage } from "./storage";

export type { TSessionStorage };
/** The `storage` namespace: `<Provider>` is the provider component. */
export default {
	/** The provider component, used as `<Storage.Provider>`. */
	Provider,
};
