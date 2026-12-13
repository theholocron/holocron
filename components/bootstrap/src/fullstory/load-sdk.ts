/** The FullStory browser SDK, as the one module this package imports from it. */
export type FullStorySdk = typeof import("@fullstory/browser");

let loading: Promise<FullStorySdk | undefined> | undefined;

/**
 * Loads the FullStory SDK the first time it is asked for, and the same module after that. The SDK is an optional
 * peer dependency, so an application that never turns FullStory on ships none of it. It resolves to `undefined`
 * when the SDK is not installed, and nothing is recorded.
 *
 * @returns The SDK, or `undefined` when it cannot be loaded.
 */
export const loadSdk = (): Promise<FullStorySdk | undefined> => {
	if (loading === undefined) {
		loading = import("@fullstory/browser").catch(() => undefined);
	}

	return loading;
};
