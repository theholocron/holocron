/** The words of one `close work` run for the checks it waits on. */
export interface ChecksWording {
	/** The id and title of the row. */
	id: string;
	/** What the sentence is about: `ci / Required checks` or `the required checks`. */
	subject: string;
	/** The verb that goes with the subject: `is` or `are`. */
	are: string;
	/** `it is` or `they are`, for "until ... green". */
	they: string;
	/** What the state `none` means, after the verb. */
	unknown: string;
}
