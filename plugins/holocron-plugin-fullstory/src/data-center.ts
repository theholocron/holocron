/** The data center a FullStory API key names in its prefix (`na1.` or `eu1.`), or `undefined` for an older key with none. */
export function dataCenterOf(apiKey: string): string | undefined {
	return /^([a-z]{2}\d)\./.exec(apiKey)?.[1];
}

/** A label for the organization behind a key. FullStory's API names no organization, so the label is the vendor and the key's data center. */
export function orgLabel(apiKey: string): string {
	const center = dataCenterOf(apiKey);
	return center ? `fullstory (${center})` : "fullstory";
}
