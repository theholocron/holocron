import type { ServerResponse } from "node:http";

/**
 * Writes a web `Response` (what Sentinel's handlers return) to Node's response: the status, the headers and the whole
 * body.
 *
 * @param res - Node's response.
 * @param response - What the handler returned.
 */
export async function sendWebResponse(res: ServerResponse, response: Response): Promise<void> {
	const headers: Record<string, string> = {};
	response.headers.forEach((value, name) => {
		headers[name] = value;
	});
	const body = Buffer.from(await response.arrayBuffer());
	res.writeHead(response.status, headers);
	res.end(body);
}
