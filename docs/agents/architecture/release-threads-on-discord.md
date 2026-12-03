# Release threads on Discord

Issue #2777, spec `tech-npm-token-and-release-announcements` (SPEC-0119), Part 2. This is the Discord side: the
`Notifications` methods and the client calls under them. The `sync releases` command and the `release.yml` job are
separate.

## The methods

All five are optional on `Notifications` (`cli/cli/src/plugin/capabilities/capabilities.type.ts`); `send()` is unchanged.

- `sendWithId(channel, message, options?)` (`options.suppressEmbeds`, default `true`; `false` sends no flag, which `sync releases` uses for the announcement and writes its links `<...>` instead, #2847) posts through the channel's webhook (`webhooks.executeAndWait`, `?wait=true`) and returns
  `{ id, channelId }`. The channel resolves as `send` resolves it (alias, raw URL, `defaultChannel`, the default webhook).
  The bot token is never involved on that path, so it cannot reach a custom `baseUrl` through this call. When no webhook
  can be found at all (the `AuthError` the default webhook throws, and a channel was named), it posts as the bot in the
  server's channel of that name (`channels.createMessage`, embeds suppressed; a message over 2,000 characters is refused,
  not cut, because the marker line is last). That is the path a machine takes: the channel webhooks are GitHub secrets,
  which cannot be read back (#2827). Any other error from the lookup is not caught.
- `findMessage(channel, marker)` reads the layout channel named `channel` as the bot (a webhook cannot read), a page of 100
  messages at a time with the `before` cursor, up to 10 pages (1,000 messages), and returns the newest whose content
  contains `marker`, plus `threadId` from the message's `thread` field. A message older than that is not found, so a
  caller treats "not found" as "post again" only for a release that is recent.
- `startThread(message, name)` is `POST /channels/{channel}/messages/{message}/threads` as the bot, name cut to 100
  characters, auto-archive 7 days. A message has one thread; a second start is a 400, so callers read `threadId` first.
- `postToThread(threadId, lines)` packs lines into messages of at most 2,000 characters (`chunkLines()`), never splitting
  a line (a single line over the limit is cut), and posts each as the bot into the thread's id with embeds suppressed
  (`SuppressEmbeds`): the thread is a list of links to npm, which would otherwise unfurl into a preview card each (#2836).
- `readThread(threadId)` pages the thread's messages (100 at a time, guarded at 50 pages) and returns the texts oldest first.

## The client

`@theholocron/discord-client`: `webhooks.executeAndWait` now returns `{ id, channel_id }`; `channels.messages` takes a
`before` id; `DiscordChannelMessage.thread`; `channels.startThread`; `threads.post`; `threads.messages`. A 403 on a thread
call becomes a `ProviderApiError` (status kept) whose message names the missing permission: Create Public Threads to start,
Send Messages in Threads to post. The plugin peers on the client through the `peers` catalog, and the floor is
`^1.58.0-alpha.70` (#2818): `1.58.0-alpha.70` is the first release with these calls (`.69` has none of them), and a
prerelease floor is needed because no stable `1.58.0` exists yet, so `^1.58.0` would match no published version. The
range also accepts the stable `1.58.0` and later releases once they ship.

## Doctor

`doctor notifications` has one row, `release-threads` (`releaseThreadChecks()`, `commands/release-thread-checks/`), only
when the layout has a `releases` channel. Discord's `inspect` fills `botThreads` for a text channel named `releases` the
way it does for a feed forum (`botThreadsIn()`: View Channel, Create Public Threads and Send Messages in Threads after the
channel's overwrites; the owner and an Administrator pass), and the row fails when `post` is false, the channel is missing,
or the permissions could not be read.

The bot's thread permissions normally come from its role (`BOT_NEEDS`), so a channel needs no overwrite for them. When one
is added by hand on a locked channel (the bot's own member overwrite also holding thread bits), `accessOf()` ignores the
thread bits, as `overwriteKey()` already did for setup, so the access check reads it as the layout's access instead of
"custom" (#2802).

## Not verified live

That a `wait=true` webhook post returns an id the bot can thread on, and the real permission responses, are covered by
stubbed tests only.
