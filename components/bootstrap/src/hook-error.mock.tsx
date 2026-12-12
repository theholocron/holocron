/** The hook to call. */
export interface HookErrorProps {
	/** Called while rendering; what it throws is shown. */
	hook: () => unknown;
}

/** Calls a hook and renders the message it throws, so a story can check the error of a hook used outside its provider. */
export function HookError(props: HookErrorProps) {
	try {
		props.hook();
	} catch (error: unknown) {
		return <div data-testid="error-message">{error instanceof Error ? error.message : String(error)}</div>;
	}

	return null;
}
