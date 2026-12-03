import type { NotificationsLayout } from "../../plugin/index.js";

/** The first reason a channel's `webhook.handOff` cannot work (it is not a boolean), or undefined. */
export function webhookHandOffProblem(layout: NotificationsLayout): string | undefined {
	for (const channel of (layout.categories ?? []).flatMap((c) => c.channels ?? [])) {
		const hand = typeof channel.webhook === "object" && channel.webhook ? channel.webhook.handOff : undefined;
		if (hand !== undefined && typeof hand !== "boolean") {
			return `channel \`${channel.name}\`: \`webhook.handOff\` must be true or false, not ${String(hand)}`;
		}
	}
	return undefined;
}
