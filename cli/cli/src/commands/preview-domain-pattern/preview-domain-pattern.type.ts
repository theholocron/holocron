/** A checked `previewDomain` pattern, as {@link previewDomainPattern} returns it. */
export interface PreviewDomainPattern {
	/** The pattern as written, such as `<branch-slug>-<app>.preview.example.dev`. */
	pattern: string;
	/** The first label, with its placeholders: `<branch-slug>-<app>`. */
	label: string;
	/** The literal rest of the host, the only zone the feature writes in: `preview.example.dev`. */
	zone: string;
}
