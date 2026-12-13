import { useFullStory } from "./index";

/** Shows whether recording is on and has started. */
export function TestComponent() {
	const { consented, ready } = useFullStory();

	return (
		<div data-testid="fullstory-state">
			{consented ? "Consented" : "Not consented"}, {ready ? "ready" : "not ready"}
		</div>
	);
}
