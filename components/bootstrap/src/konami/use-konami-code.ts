import { konami } from "@theholocron/misc-utils";
import * as React from "react";

/**
 * Listens on the document for the Konami code. It stops listening once the code is entered.
 *
 * @returns `true` once the code has been entered.
 */
export function useKonamiCode(): boolean {
	const [hasEnteredCode, setHasEnteredCode] = React.useState(false);

	React.useEffect(() => {
		const handleKonamiCode = (event: KeyboardEvent) => {
			if (konami.is(event)) {
				setHasEnteredCode(true);
				document.removeEventListener("keydown", handleKonamiCode);
			}
		};

		document.addEventListener("keydown", handleKonamiCode);

		return () => {
			document.removeEventListener("keydown", handleKonamiCode);
		};
	}, []);

	return hasEnteredCode;
}
