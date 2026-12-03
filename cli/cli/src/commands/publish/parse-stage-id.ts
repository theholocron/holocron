/**
 * The stage id `npm stage publish` prints, as in `+ @scope/name@0.0.1 (staged with id <uuid>)`.
 * `undefined` when the output carries none.
 */
export function parseStageId(output: string): string | undefined {
	return /staged with id ([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(output)?.[1];
}
