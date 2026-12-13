/** The sound library, `button-sounds`, as the one module this package imports from it. */
export type SoundEngine = typeof import("button-sounds");

let loading: Promise<SoundEngine | undefined> | undefined;

/**
 * Loads the sound library the first time a sound is played, and the same module after that. The library is an
 * optional peer dependency and ships its samples, so nothing of it is fetched until a sound is asked for. It resolves
 * to `undefined` when the library is not installed, and the sound is skipped.
 */
export const loadEngine = (): Promise<SoundEngine | undefined> => {
	if (loading === undefined) {
		loading = import("button-sounds").catch(() => undefined);
	}
	return loading;
};
