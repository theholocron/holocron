/** What a person needs to make one token an instance holds (spec `tech-new-instance-command`). Names and addresses only. */
export interface TokenGuide {
	/** The variable the Environment holds it as. */
	name: string;
	/** Whether a plugin declares this token. When not, nothing else is known and the person has to know where it comes from. */
	declared: boolean;
	/** The vendor page that makes it, when the plugin names one. */
	page?: string;
	/** The permissions it must have, from the plugin's declaration. */
	required: string[];
	/** The permissions it must not have. */
	absent: string[];
	/** The layer whose declaration the permissions are read from: the instance's own, else `prod`'s (a layer a token has no rules for yet). */
	from?: string;
}
