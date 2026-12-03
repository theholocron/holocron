import type { HandOffHeartbeatsInput, HandOffHeartbeatsResult } from "../heartbeat-handoff/index.js";

/** One channel webhook's URL, to be written for the 1Password import. The URL is a credential. */
export interface WebhookHandOff {
	/** The secret's name, as the layout's `webhook` stores it (`HOLOCRON_NOTIFY_WEBHOOK_<CHANNEL>` by default). */
	secret: string;
	/** The webhook's posting URL. Never printed, logged or kept past the file. */
	url: string;
}

/** What {@link handOffWebhooks} needs: the webhooks, where the repository is and the same test seams as the heartbeats'. */
export interface HandOffWebhooksInput extends Omit<HandOffHeartbeatsInput, "pings"> {
	/** The webhooks to hand over, one per channel that asked for it. */
	webhooks: readonly WebhookHandOff[];
}

/** The outcome of a hand-off: the secret names written (never the values) and why it failed or was skipped. */
export type HandOffWebhooksResult = HandOffHeartbeatsResult;
