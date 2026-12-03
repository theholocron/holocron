/**
 * A plugin's way to say which token it was built with: the vendor's id for the token this plugin instance resolved
 * (what `holocron provider <name> revoke <id>` takes), or `undefined` when the vendor cannot say. It never returns or
 * logs a value.
 */
export type ReadTokenId = () => Promise<string | undefined>;
