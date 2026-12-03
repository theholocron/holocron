/**
 * Where the secrets of an app's preview instance come from, as its `deployment` options declare them
 * (`instances.preview`, spec `tech-new-instance-command`). Names and non-secret constants only.
 */
export interface InstanceDeclaration {
	/** Names the CLI makes up (`GENERATED_SECRETS`). */
	generate: string[];
	/** Names with a fixed, non-secret value, written to the Environment as they are. */
	values: Record<string, string>;
	/** Names read from the `prod` layer's Environment, only when the entry is not concealed. */
	copy: string[];
}
