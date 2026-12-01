import { type DiscordChannelMessage, MessageFlag } from "../rest.js";

/** The embed kinds Discord draws itself from a link. Any other kind was built on purpose by a webhook or a bot. */
const LINK_PREVIEW_KINDS: ReadonlySet<string> = new Set(["link", "article", "image", "video", "gifv"]);

/**
 * What `cleanup embeds` does with one message: `hide` when every embed is a link preview and the message does not hide
 * them yet, `skip` when it carries an embed that is not one (the flag would hide it too: Discord treats an embed with no
 * `type` as `rich`), and `none` when there is nothing to do (no embed, or the previews are already hidden).
 */
export function previewAction(message: Pick<DiscordChannelMessage, "embeds" | "flags">): "hide" | "skip" | "none" {
	const embeds = message.embeds ?? [];
	if (embeds.length === 0) return "none";
	if (embeds.some((embed) => !LINK_PREVIEW_KINDS.has(embed.type ?? "rich"))) return "skip";
	return ((message.flags ?? 0) & MessageFlag.SuppressEmbeds) === 0 ? "hide" : "none";
}
