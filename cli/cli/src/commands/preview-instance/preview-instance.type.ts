/** A preview instance an app declares: a project of its own and the domain it serves. */
export interface PreviewInstance {
	project: string;
	domain?: string;
}
