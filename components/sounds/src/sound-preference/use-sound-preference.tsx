import * as React from "react";

import { SoundProvider } from "../sound-provider";
import type { SoundChoice, SoundPreference, SoundPreferenceProviderProps } from "./sound-preference.type";
import {
	DEFAULT_STORAGE_KEY,
	noSystemReason,
	readChoice,
	readSystemReason,
	resolveSound,
	subscribeChoice,
	subscribeSystem,
	writeChoice,
} from "./sound-preference.utils";

const SoundPreferenceContext = React.createContext<SoundPreference | undefined>(undefined);

const serverChoice = (): SoundChoice => "system";

/**
 * Keeps a person's sound choice, like a theme switch does, and turns sound on for what is under it. It renders a
 * {@link SoundProvider} with the resolved `enabled`, so the app needs no glue: put {@link SoundToggle} anywhere below it.
 * The choice is `"system"`, `"on"` or `"off"`, kept in `localStorage` and followed across tabs. With `"system"`, sound is
 * off when the user asks for reduced motion or Data Saver, and otherwise follows `defaultEnabled` (off unless set).
 *
 * @remarks
 * It is safe to render on the server: the server and the first client render both use `"system"` and what
 * `defaultEnabled` says, and the stored choice is read right after hydration. A person who chose `"on"` while
 * `defaultEnabled` is `false` may see the switch change once on load, which no storage read can avoid.
 *
 * @example
 * ```tsx
 * <SoundPreferenceProvider volume={0.25}>
 *   <App />
 * </SoundPreferenceProvider>
 * ```
 */
export function SoundPreferenceProvider(props: SoundPreferenceProviderProps) {
	const { baseUrl, children, defaultEnabled = false, storageKey = DEFAULT_STORAGE_KEY, volume } = props;
	const subscribe = React.useMemo(() => subscribeChoice(storageKey), [storageKey]);
	const read = React.useCallback(() => readChoice(storageKey), [storageKey]);
	const choice = React.useSyncExternalStore(subscribe, read, serverChoice);
	const system = React.useSyncExternalStore(subscribeSystem, readSystemReason, noSystemReason);
	const setChoice = React.useCallback((next: SoundChoice) => writeChoice(storageKey, next), [storageKey]);
	const { enabled, reason } = resolveSound(choice, system, defaultEnabled);
	const preference = React.useMemo<SoundPreference>(
		() => ({ choice, enabled, reason, setChoice }),
		[choice, enabled, reason, setChoice]
	);

	return (
		<SoundPreferenceContext.Provider value={preference}>
			<SoundProvider baseUrl={baseUrl} enabled={enabled} volume={volume}>
				{children}
			</SoundProvider>
		</SoundPreferenceContext.Provider>
	);
}

/**
 * Reads the sound preference of the {@link SoundPreferenceProvider} above: the stored `choice`, the resolved `enabled`,
 * the `reason` when the system turned sound off, and `setChoice`. Use it to build your own control; {@link SoundToggle}
 * is one. It throws when there is no provider above, because a switch that changes nothing is a bug to see early.
 *
 * @example
 * ```tsx
 * const { enabled, setChoice } = useSoundPreference();
 * <button onClick={() => setChoice(enabled ? "off" : "on")}>Sound is {enabled ? "on" : "off"}</button>
 * ```
 */
export function useSoundPreference(): SoundPreference {
	const preference = React.useContext(SoundPreferenceContext);
	if (preference === undefined) {
		throw new Error("useSoundPreference needs a SoundPreferenceProvider above it.");
	}
	return preference;
}
