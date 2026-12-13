import * as React from "react";

import type { SoundOffReason } from "../sound-preference";
import { useSoundPreference } from "../sound-preference";

/** The props of {@link SoundToggle}. */
export interface SoundToggleProps {
	/** A class for the wrapping element. The controls take no other styling from the package. */
	className?: string;
	/** The name of the switch, read aloud and shown. Defaults to `"Sound"`. */
	label?: string;
	/** The name of the button that goes back to following the system. Defaults to `"Follow system"`. */
	systemLabel?: string;
}

const REASON_TEXT: Record<SoundOffReason, string> = {
	"reduced-motion": "Off: your system asks for reduced motion.",
	"save-data": "Off: your system asks to save data. Turn it on to hear sounds anyway.",
};

/**
 * A switch for sound, and a button to follow the system, for use under a {@link SoundPreferenceProvider}. The switch is a
 * `button` with `role="switch"` and `aria-checked`, so it works with Tab, Space and Enter and a screen reader announces
 * its state. Next to it, text says "On" or "Off", and why when the system turned sound off. Under reduced motion the switch
 * has `aria-disabled` set and does nothing, since sounds never play then; under Data Saver it still lets a person turn sound on.
 *
 * @remarks
 * It adds no styles, so the browser's own focus ring shows; style it with `className` and the `button` elements inside.
 *
 * @example
 * ```tsx
 * <SoundToggle label="Interface sounds" />
 * ```
 */
export function SoundToggle(props: SoundToggleProps) {
	const { className, label = "Sound", systemLabel = "Follow system" } = props;
	const { choice, enabled, reason, setChoice } = useSoundPreference();
	const statusId = React.useId();
	const locked = reason === "reduced-motion";
	const status = reason === undefined ? (enabled ? "On" : "Off") : REASON_TEXT[reason];

	return (
		<span className={className}>
			<button
				aria-checked={enabled}
				aria-describedby={statusId}
				aria-disabled={locked || undefined}
				onClick={() => {
					if (!locked) {
						setChoice(enabled ? "off" : "on");
					}
				}}
				role="switch"
				type="button"
			>
				{label}
			</button>
			<span aria-live="polite" id={statusId}>
				{status}
			</span>
			<button aria-pressed={choice === "system"} onClick={() => setChoice("system")} type="button">
				{systemLabel}
			</button>
		</span>
	);
}
