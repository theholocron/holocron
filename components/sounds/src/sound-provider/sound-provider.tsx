import * as React from "react";

/** The settings {@link SoundProvider} shares with every {@link useSound} under it. */
export interface SoundSettings {
	/**
	 * Where the samples are fetched from, the folder of the `button-sounds` `assets` files. Leave it out to use the
	 * library's own default, a public CDN; set it to a path of your own to self-host them.
	 */
	baseUrl?: string;
	/** Whether sounds play at all. `false` without a {@link SoundProvider}: sound is opt-in. */
	enabled: boolean;
	/** The volume from `0` to `1`. */
	volume: number;
}

/** The volume sounds play at when {@link SoundProviderProps.volume} is not set: quiet, so it does not startle anyone. */
export const DEFAULT_VOLUME = 0.3;

/** What {@link useSound} reads without a provider: sound off. */
export const SoundContext = React.createContext<SoundSettings>({ enabled: false, volume: DEFAULT_VOLUME });

/** The props of {@link SoundProvider}. */
export interface SoundProviderProps {
	/** Where the samples are fetched from. See {@link SoundSettings.baseUrl}. */
	baseUrl?: string;
	/** The part of the app that may play sounds. */
	children: React.ReactNode;
	/** Whether sounds play. Defaults to `true`; bind it to your user's own on/off setting so they can mute the app. */
	enabled?: boolean;
	/** The volume from `0` to `1`. Defaults to `0.3`. */
	volume?: number;
}

/**
 * Turns sounds on for the components under it. Without a provider no component plays a sound, so sound is opt-in.
 * Sounds are also skipped when the user's system asks for reduced motion, whatever `enabled` says.
 *
 * @remarks
 * Accessibility: sound never carries information on its own, it only repeats what the interface already shows. Give
 * users a way to turn it off and pass their choice as `enabled`.
 *
 * @example
 * ```tsx
 * <SoundProvider enabled={prefs.sound} volume={0.25}>
 *   <App />
 * </SoundProvider>
 * ```
 */
export function SoundProvider(props: SoundProviderProps) {
	const { baseUrl, children, enabled = true, volume = DEFAULT_VOLUME } = props;
	const settings = React.useMemo<SoundSettings>(() => ({ baseUrl, enabled, volume }), [baseUrl, enabled, volume]);

	return <SoundContext.Provider value={settings}>{children}</SoundContext.Provider>;
}
