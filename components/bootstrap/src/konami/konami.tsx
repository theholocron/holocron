import * as React from "react";

import { type WithChildren } from "../type";
import { useKonamiCode } from "./use-konami-code";

const Context = React.createContext<boolean | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Konami";

/**
 * Listens for the Konami code on the document and shares whether it has been entered. It stops listening
 * once the code is entered, so the value never goes back to `false`. Read it with {@link useKonami}.
 *
 * Accessibility: it adds no markup and listens for keys without stopping them. Do not hide anything a person needs
 * behind the code.
 *
 * @example
 * ```tsx
 * <Konami.Provider>
 *   <App />
 * </Konami.Provider>
 * ```
 */
export function Provider(props: WithChildren) {
	const hasEnteredCode = useKonamiCode();

	return <Context value={hasEnteredCode}>{props.children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/Konami";

/**
 * Reads whether the Konami code has been entered.
 *
 * @returns `true` once the code has been entered.
 * @throws When called outside a `Konami.Provider`.
 */
export function useKonami(): boolean {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error(`useKonami must be used within Konami.Provider!`);
	}

	return context;
}
