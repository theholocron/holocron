import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";

const root = document.getElementById("root");

if (!root) {
	throw new Error("The page has no #root element to render into.");
}

createRoot(root).render(
	<StrictMode>
		<Provider>
			<App />
		</Provider>
	</StrictMode>
);
