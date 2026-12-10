import type { CiRequestDescription } from "../../plugin/index.js";

/** Prints the request a `ci` provider would send, for the `--dry-run` of `cutover ci` and `update ci`. */
export function printCiRequest(request: CiRequestDescription, print: (line: string) => void): void {
	print("Would send:");
	print(`  ${request.method} ${request.url}`);
	for (const [name, value] of Object.entries(request.headers)) print(`  ${name}: ${value}`);
	print("");
	if (request.body === undefined) return;
	for (const line of JSON.stringify(request.body, null, 2).split("\n")) print(`  ${line}`);
	print("");
}
