import { Provider } from "@theholocron/holocron-adapter-tamagui";
import * as React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./app.tsx";

const root = document.getElementById("root");

if (!root) {
	throw new Error("The #root element is missing from index.html.");
}

ReactDOM.createRoot(root).render(
	<React.StrictMode>
		<Provider>
			<App />
		</Provider>
	</React.StrictMode>
);
