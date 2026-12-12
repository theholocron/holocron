import { Provider } from "@theholocron/holocron-adapter-tamagui";
import * as React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./app";

const root = document.getElementById("root");
if (!root) {
	throw new Error("The page has no #root element to render into.");
}

ReactDOM.createRoot(root).render(
	<React.StrictMode>
		<Provider>
			<App />
		</Provider>
	</React.StrictMode>
);
