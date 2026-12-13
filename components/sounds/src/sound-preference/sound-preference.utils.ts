import type { SoundChoice, SoundOffReason } from "./sound-preference.type";

/** The `localStorage` key the choice is kept under when the app names none. */
export const DEFAULT_STORAGE_KEY = "holocron-sound";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Where a choice lives when `localStorage` throws or is empty of it: the page's own memory, for this session. */
const memory = new Map<string, SoundChoice>();
const listeners = new Set<() => void>();

const parseChoice = (value: unknown): SoundChoice | undefined =>
	value === "system" || value === "on" || value === "off" ? value : undefined;

/** The stored choice, `"system"` when nothing is stored or storage cannot be read. Never throws. */
export const readChoice = (key: string): SoundChoice => {
	try {
		const stored = parseChoice(window.localStorage.getItem(key));
		if (stored !== undefined) {
			return stored;
		}
	} catch {
		// Blocked or unavailable storage: fall through to the session's memory.
	}
	return memory.get(key) ?? "system";
};

/** Keeps a choice and tells this tab's subscribers. Storage that throws is replaced by memory. Never throws. */
export const writeChoice = (key: string, choice: SoundChoice): void => {
	try {
		window.localStorage.setItem(key, choice);
		memory.delete(key);
	} catch {
		memory.set(key, choice);
	}
	listeners.forEach((listener) => listener());
};

/** Calls `onChange` when the choice may have changed: a write in this tab, or another tab's `storage` event. */
export const subscribeChoice =
	(key: string) =>
	(onChange: () => void): (() => void) => {
		const onStorage = (event: StorageEvent) => {
			if (event.key === key || event.key === null) {
				onChange();
			}
		};
		listeners.add(onChange);
		window.addEventListener("storage", onStorage);
		return () => {
			listeners.delete(onChange);
			window.removeEventListener("storage", onStorage);
		};
	};

type ConnectionLike = {
	addEventListener?: (type: "change", listener: () => void) => void;
	removeEventListener?: (type: "change", listener: () => void) => void;
	saveData?: boolean;
};

const connection = (): ConnectionLike | undefined =>
	(navigator as Navigator & { connection?: ConnectionLike }).connection;

/** What the user's system asks for right now: reduced motion first, then Save-Data. `undefined` when it asks for neither. */
export const readSystemReason = (): SoundOffReason | undefined => {
	if (window.matchMedia?.(REDUCED_MOTION)?.matches === true) {
		return "reduced-motion";
	}
	return connection()?.saveData === true ? "save-data" : undefined;
};

/** Calls `onChange` when either setting changes while the page is open. */
export const subscribeSystem = (onChange: () => void): (() => void) => {
	const query = window.matchMedia?.(REDUCED_MOTION);
	const link = connection();
	query?.addEventListener?.("change", onChange);
	link?.addEventListener?.("change", onChange);
	return () => {
		query?.removeEventListener?.("change", onChange);
		link?.removeEventListener?.("change", onChange);
	};
};

/** The server's answer for the system's settings: it asks for nothing. */
export const noSystemReason = (): SoundOffReason | undefined => undefined;

/**
 * Applies the rules: an explicit `"off"` is off; reduced motion silences `"on"` and `"system"` alike (sounds never play
 * under it); an explicit `"on"` beats Save-Data; `"system"` follows Save-Data, then `defaultEnabled`.
 */
export const resolveSound = (
	choice: SoundChoice,
	system: SoundOffReason | undefined,
	defaultEnabled: boolean
): { enabled: boolean; reason?: SoundOffReason } => {
	if (choice === "off") {
		return { enabled: false };
	}
	if (system === "reduced-motion") {
		return { enabled: false, reason: system };
	}
	if (choice === "on") {
		return { enabled: true };
	}
	return system === "save-data" ? { enabled: false, reason: system } : { enabled: defaultEnabled };
};
