/** What a person chose for sound: follow their system, or force it on or off. */
export type SoundChoice = "system" | "on" | "off";

/** Why the system turned sound off by itself: reduced motion is asked for, or Data Saver (Save-Data) is on. */
export type SoundOffReason = "reduced-motion" | "save-data";

/** What {@link useSoundPreference} returns. */
export interface SoundPreference {
	/** The stored choice. `"system"` until a person picks one, and always `"system"` on the server. */
	choice: SoundChoice;
	/** Whether sound plays now: the choice, with what the system asks for applied. This is what `SoundProvider` gets. */
	enabled: boolean;
	/** Why the system turned sound off, when it did. `undefined` when sound is off because of the choice or the default. */
	reason?: SoundOffReason;
	/** Keeps a new choice, in this tab and in every other one. */
	setChoice: (choice: SoundChoice) => void;
}

/** The props of {@link SoundPreferenceProvider}. */
export interface SoundPreferenceProviderProps {
	/** Where the samples are fetched from. See `SoundSettings.baseUrl`. */
	baseUrl?: string;
	/** The part of the app that may play sounds. */
	children: React.ReactNode;
	/** What `"system"` resolves to when the system asks for nothing. Defaults to `false`: sound stays opt-in. */
	defaultEnabled?: boolean;
	/** The `localStorage` key the choice is kept under. Defaults to `"holocron-sound"`. */
	storageKey?: string;
	/** The volume from `0` to `1`. Defaults to `0.3`. */
	volume?: number;
}
