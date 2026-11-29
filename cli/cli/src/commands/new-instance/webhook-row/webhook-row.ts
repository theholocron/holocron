import type { CheckRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

/**
 * The first read-back of `holocron new instance`: the instance's webhook answers `405` to a plain GET, which proves the
 * function is deployed and routing (the same assertion the Checkly uptime check makes). Names and a status only.
 *
 * @param input.domain - The domain the instance serves.
 * @param input.fetch - The HTTP call; defaults to the global `fetch`.
 */
export async function webhookRow(input: { domain: string; fetch?: typeof fetch }): Promise<CheckRow> {
	const id = "instance:webhook";
	const title = "the webhook answers a GET with 405";
	const url = `https://${input.domain}/api/webhook`;
	try {
		const { status } = await (input.fetch ?? fetch)(url, { method: "GET" });
		return status === 405
			? { id, title, status: "ok", detail: `${url} answers 405`, problems: [] }
			: { id, title, status: "fail", detail: `${url} answers ${status}, not 405`, problems: [] };
	} catch (err) {
		return { id, title, status: "fail", detail: `${url} could not be reached: ${errorMessage(err)}`, problems: [] };
	}
}
