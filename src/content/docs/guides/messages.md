---
title: Messages
description: Send messages, reply in threads and Forum posts, mention people, attach files, add embeds and react.
sidebar:
  order: 5
---

## Sending

```sh
curl https://chat.hasht.net/api/channels/$CHANNEL_ID/messages \
  -H "Authorization: Bearer $HASHT_BOT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"body": "Deploy **finished** in 42s", "client_id": "5f0c3c8e-7f4e-4b5f-8f0a-2b6c9d1e4a77"}'
```

- `body` is Markdown, up to 4000 characters. A message needs a body, a file
  or an embed.
- `client_id` makes retries safe; see
  [Retrying sends safely](/guides/http-api/#retrying-sends-safely).
- The answer is `201` with the message.

The bot can send wherever its roles let it. Sends count against the
channel's [send budget](/guides/rate-limits/), and a channel's slow mode
applies to bots too (`429` with `code: "slow_mode"`).

## Replies, threads and Forum posts

- **Inline reply:** set `reply_to_id` to the message you're answering. It
  must be in the same place: the same thread, or the channel's top level.
- **Thread reply:** set `parent_message_id` to the thread's root, a
  top-level message in the same channel.
- **Forum post:** in a Forum channel, set `forum_title` to start a post,
  and optionally `forum_tags` from the channel's allowed tags. To reply in a
  post, set `parent_message_id` to the post.

## Mentions

Mention someone with `@username` in the body. `@channel` and `@here` stay
plain text unless you opt in, so a bot echoing what people type can't ping a
whole channel by accident:

```json
{ "body": "@here the build is broken", "allowed_mentions": { "parse": ["everyone"] } }
```

The bot's roles also need to allow mentioning everyone.

## Files

Upload a file to the channel first, then send it:

```sh
curl https://chat.hasht.net/api/channels/$CHANNEL_ID/attachments \
  -H "Authorization: Bearer $HASHT_BOT_TOKEN" \
  -F "file=@report.pdf"
```

The answer includes the upload's `id`. Pass it in `attachment_ids`, up to 10
per message, in a send to the same channel. An upload nothing claims is
removed after a while.

`GET /api/channels/{channel_id}/attachment-upload-limit` tells you the
largest file the channel accepts. A larger one is refused with `400`.

To download a file, request its `url` with the bot token. Where the instance
keeps files in object storage, it may answer `302` with a short-lived
storage URL; follow it without the token.

## Embeds

Bots can attach up to 10 embed cards to a message:

```json
{
  "body": "",
  "embeds": [
    {
      "title": "Build #1842 passed",
      "url": "https://ci.example.com/builds/1842",
      "description": "All **312** tests passed.",
      "color": 3066993,
      "fields": [
        { "name": "Branch", "value": "main", "inline": true },
        { "name": "Duration", "value": "4m 12s", "inline": true }
      ],
      "footer": { "text": "CI" },
      "timestamp": "2026-01-15T09:30:00Z"
    }
  ]
}
```

| Part | Limit |
| --- | --- |
| `title` | 256 characters |
| `description` | 4096 characters, Markdown |
| `fields` | 25, each with a `name` up to 256 and a `value` up to 1024 characters |
| `footer.text` | 2048 characters |
| `author.name` | 256 characters |
| All embeds together | 6000 characters of text |

`color` is a 24-bit integer, such as `16711680` for `#ff0000`. Images in
`thumbnail` and `image` must be http(s) URLs. Viewers load them through the
instance, so they never contact your image host directly.

## Editing and deleting

- `PATCH /api/messages/{message_id}` changes one of the bot's own messages.
  Omitting `embeds` or `components` keeps them, and `[]` removes them. A bot
  can't edit anyone else's message.
- `DELETE /api/messages/{message_id}` deletes one of the bot's messages, or
  anyone's when its roles grant **Manage Messages**.

## Reactions

```sh
curl https://chat.hasht.net/api/messages/$MESSAGE_ID/reactions \
  -H "Authorization: Bearer $HASHT_BOT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"emoji": "✅"}'
```

`emoji` is a Unicode emoji, or `custom:<id>` for one of the server's custom
emoji. Remove the bot's reaction with
`DELETE /api/messages/{message_id}/reactions/{emoji}`.
