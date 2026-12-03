import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../config/index.js";
import type {
	Monitoring,
	MonitoringAlertSettings,
	Notifications,
	NotificationsAccess,
	NotificationsForumTag,
	NotificationsReaction,
	PluginLoader,
	RuntimeContext,
	Secrets,
	SecretScope,
} from "../../plugin/index.js";

export type NotificationsChannelAddPrint = (line: string) => void;

export interface RunNotificationsChannelAddInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** Channel name. */
	name: string;
	/** Put the channel under this category (created if missing). */
	category?: string;
	topic?: string;
	/** Also create an inbound webhook for the channel and store its URL as a secret. */
	withWebhook?: boolean;
	/** Webhook display name. Defaults to the channel name. */
	webhookName?: string;
	/** Secret to store the URL in. Defaults to `HOLOCRON_NOTIFY_WEBHOOK_<CHANNEL>`. */
	secret?: string;
	/** Where the secret lives. Defaults to the org (`context.org`). */
	scope?: SecretScope;
	/** Which `notifications` provider, when several can provision. */
	provider?: string;
	loader?: PluginLoader;
	print?: NotificationsChannelAddPrint;
	logger?: Logger;
}

/** What happened to a channel's webhook. */
export interface WebhookOutcome {
	name: string;
	created: boolean;
	/** The secret the URL was stored in, when it was. */
	secret?: string;
	stored: boolean;
	/** Settings of the webhook that were set (`"avatar"`). */
	updated?: string[];
	/** Whether the URL was passed on for the private credentials file (the layout's `handOff`); the URL itself never is. */
	handOff?: boolean;
	/** Why nothing was stored, when nothing was. */
	note?: string;
}

export interface ChannelOutcome {
	name: string;
	category?: string;
	created: boolean;
	/** Settings of an existing channel that disagreed with the layout and were changed. */
	updated?: string[];
	webhook?: WebhookOutcome;
	/** The monitoring provider's alert channel for this channel, when it is fed by one. */
	/** The dedicated webhook the relay Worker posts through, when the channel is fed by the error tracker. */
	relayWebhook?: { name: string; created: boolean; updated?: string[] };
	/** The webhooks of the channel's other relay sources, by source id. */
	relayWebhooks?: Array<{ source: string; name: string; created: boolean; updated?: string[] }>;
	alertChannel?: { name: string; created: boolean; updated: string[]; subscribed: number };
}

export interface NotificationsChannelAddReport {
	status: "ok" | "fail" | "dry-run";
	channel?: ChannelOutcome;
	message?: string;
}

/** What {@link provisionChannel} needs, already resolved. */
export interface ProvisionDeps {
	notifications: Notifications;
	/** Only needed for channels that ask for a webhook. */
	secrets?: Secrets;
	/** Only needed for channels fed by the monitoring provider. */
	monitoring?: Monitoring;
	/**
	 * Receives the URL of a channel's relay webhook. The URL is a credential, so it travels here and nowhere else:
	 * never into the report, never printed.
	 */
	onRelayWebhook?: (url: string, source?: string) => void;
	/**
	 * Receives the URL of a channel's webhook whose layout sets `handOff`, with the name of its secret. The URL is a
	 * credential, so it travels here and nowhere else: never into the report, never printed.
	 */
	onHandOffWebhook?: (secret: string, url: string) => void;
	scope: SecretScope;
	dryRun: boolean;
	print: NotificationsChannelAddPrint;
	/**
	 * Counted as each action happens, so a step that throws part-way still counts what it
	 * already did (a created channel whose webhook then failed is still a created channel).
	 */
	tally?: { ok: number; skip: number };
}

export interface ChannelSpec {
	name: string;
	category?: string;
	topic?: string;
	/** The access this channel should end up with (its own, over its category's). */
	access?: NotificationsAccess;
	/** `"forum"` for a forum channel; a text channel when absent. */
	kind?: "text" | "forum";
	/** The tags of a forum. */
	tags?: NotificationsForumTag[];
	/** The default reaction of a forum. */
	defaultReaction?: NotificationsReaction;
	/** The idle minutes before a forum's posts are archived. */
	autoArchiveMinutes?: 60 | 1440 | 4320 | 10080;
	/** `avatar` is the image itself, as a `data:` URI. */
	webhook?: false | { name?: string; secret?: string; avatar?: string; handOff?: boolean };
	/** The monitoring provider's alerts, already resolved to the names to use. */
	feeds?: {
		monitoring?: { name: string; webhook: string; avatar?: string; alerts?: MonitoringAlertSettings };
		/** The error tracker's relay webhook, already resolved to the name to use. */
		errors?: { webhook: string; avatar?: string };
		/** The other relay sources' webhooks, one per source id, already resolved to the names to use. */
		relay?: Array<{ source: string; webhook: string; avatar?: string }>;
	};
}
