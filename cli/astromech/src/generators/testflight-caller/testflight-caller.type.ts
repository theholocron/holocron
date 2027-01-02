/** The subset of the CLI's root apps declaration needed to render protected native delivery. */
export interface TestflightApp {
	/** The configured app name. */
	readonly name: string;
	/** The app's kind; only Apple apps may use the task. */
	readonly kind?: string;
	/** The provider-specific settings (still checked by the Apple plugin). */
	readonly apple?: Record<string, unknown>;
}
