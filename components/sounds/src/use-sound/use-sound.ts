import type { SoundName } from "button-sounds";
import * as React from "react";

import { loadEngine } from "../engine";
import { SoundContext } from "../sound-provider";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Whether the user's system asks for reduced motion, read when a sound is about to play. */
function prefersReducedMotion(): boolean {
	return (
		typeof window !== "undefined" &&
		typeof window.matchMedia === "function" &&
		window.matchMedia(REDUCED_MOTION).matches
	);
}

/**
 * Returns a function that plays one sound, for a component to call from an event handler. The function does nothing
 * when there is no {@link SoundProvider} above, when the provider is not `enabled`, when the user asks for reduced
 * motion, when `name` is not set, or when the sound library is not installed or the browser blocks audio. It never
 * throws and never waits, so it is safe to call before the work the event starts.
 *
 * @remarks
 * Call it from a click or key handler: a browser plays audio only after a user gesture.
 *
 * @example
 * ```tsx
 * const play = useSound("ps5-snappy");
 * <button onClick={() => { play(); save(); }}>Save</button>
 * ```
 */
export function useSound(name?: SoundName): () => void {
	const { baseUrl, enabled, volume } = React.useContext(SoundContext);

	return React.useCallback(() => {
		if (name === undefined || !enabled || prefersReducedMotion()) {
			return;
		}

		void loadEngine().then((engine) => {
			if (engine === undefined) {
				return;
			}
			try {
				if (baseUrl !== undefined) {
					engine.setPath(baseUrl);
				}
				engine.press(name, { volume });
			} catch {
				// A sound is a nicety: a blocked or failed one is not worth an error in the app.
			}
		});
	}, [baseUrl, enabled, name, volume]);
}
