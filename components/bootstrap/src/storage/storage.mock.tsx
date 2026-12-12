import * as React from "react";

import { useStorage } from "./index";

export function TestComponent() {
	const [isSending, setIsSending] = React.useState(true);
	const storage = useStorage();
	const [data, setData] = React.useState<object>(() => storage.getAll());

	const handleClick = () => {
		if (isSending) {
			storage.sendTo("test", "value");
		} else {
			storage.removeFrom("test");
		}
		setData({ ...storage.getAll() });
		setIsSending(!isSending);
	};

	return (
		<div data-testid="mock-storage">
			<button onClick={handleClick} type="button">
				{isSending ? "Send to Storage" : "Remove from Storage"}
			</button>
			<pre>{JSON.stringify(data, null, 4)}</pre>
		</div>
	);
}
