const KEY = "fullstory-consent";
const EVENT = "fullstory-consent-change";

/** Reads whether the person agreed to session recording. It is `false` on the server and until they agree. */
export const getConsent = (): boolean => {
	try {
		return window.localStorage.getItem(KEY) === "granted";
	} catch {
		return false;
	}
};

/** Calls `onChange` when consent changes in this tab or another. Returns the function that stops it. */
export const subscribeConsent = (onChange: () => void): (() => void) => {
	window.addEventListener(EVENT, onChange);
	window.addEventListener("storage", onChange);

	return () => {
		window.removeEventListener(EVENT, onChange);
		window.removeEventListener("storage", onChange);
	};
};

/**
 * Records the person's choice. Call it from your own consent banner or settings page: `true` starts recording,
 * `false` stops it. Nothing is recorded until it has been called with `true`.
 */
export const setConsent = (granted: boolean): void => {
	try {
		window.localStorage.setItem(KEY, granted ? "granted" : "revoked");
	} catch {
		// Storage is blocked: the choice cannot be kept, so nothing is recorded.
	}
	window.dispatchEvent(new Event(EVENT));
};
