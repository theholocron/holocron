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

/** Calls each control once, as an application would, then shows whether recording has started. */
export function ControlsComponent() {
	const { anonymize, consented, identify, ready, track } = useFullStory();

	return (
		<div>
			<div data-testid="fullstory-state">
				{consented ? "Consented" : "Not consented"}, {ready ? "ready" : "not ready"}
			</div>
			<button type="button" onClick={() => identify("user-1", { displayName: "Ada" })}>
				Identify
			</button>
			<button type="button" onClick={() => track("Opened")}>
				Track
			</button>
			<button type="button" onClick={() => anonymize()}>
				Anonymize
			</button>
		</div>
	);
}
