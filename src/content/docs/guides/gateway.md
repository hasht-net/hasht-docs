---
title: Gateway
description: Connect to the realtime WebSocket, keep it alive, subscribe to servers, and reconnect without missing messages.
sidebar:
  order: 4
---

The gateway is a WebSocket that streams what happens in the bot's servers:
new messages, edits, reactions, members coming and going, and clicks on the
bot's buttons and selects. Every frame, in both directions, is a JSON object
with a `type`. All of them are listed on [Gateway events](/gateway-events/).

## Connecting

Open `wss://chat.hasht.net/api/ws` with the bot's token, either as a header:

```http
Authorization: Bearer cbot_...
```

or, where a WebSocket client can't set headers, as subprotocols:
`chat.auth` followed by the token. The instance answers with `chat.auth`
only, so the token isn't echoed back.

```js
const socket = new WebSocket('wss://chat.hasht.net/api/ws', ['chat.auth', token]);
```

A bot can hold two sockets at once. Opening a third closes the oldest, which
receives `session_revoked` with `reason: "superseded"` first.

## Hello and heartbeats

The first frame is `hello`:

```json
{ "type": "hello", "heartbeat_interval_ms": 20000, "server_version": "...", "max_upload_bytes": 26214400 }
```

Send `{"type": "heartbeat"}` every `heartbeat_interval_ms`. Each one is
answered with `heartbeat_ack`. If a few intervals pass with no ack, treat the
socket as dead and [reconnect](#reconnecting).

## Ready

Next comes `ready`: the bot itself, and every server it's in with the
channels it can read, in the order people see them.

```json
{
  "type": "ready",
  "user": { "id": "...", "username": "deploybot", "display_name": "Deploy Bot" },
  "servers": [
    {
      "id": "...",
      "name": "Platform team",
      "channels": [
        { "id": "...", "name": "general", "channel_type": "text", "position": 0, "threads_enabled": true }
      ]
    }
  ]
}
```

## Subscribing

A new socket hears nothing about channels until it subscribes. Most bots
subscribe to each server from `ready`:

```json
{ "type": "subscribe_server", "server_id": "..." }
```

That covers every channel the bot can read in the server, and keeps
following as channels are created and as roles and permissions change. Send
`unsubscribe_server` to stop.

To follow only some channels, use `subscribe` and `unsubscribe` with a
`channel_id` instead.

A socket can hold 500 channel subscriptions. Past that, or for a channel the
bot can't read or a server it isn't in, the instance answers with
`command_error`, whose `code` is `subscription_limit`, `channel_unavailable`
or `server_unavailable`:

```json
{ "type": "command_error", "command": "subscribe", "code": "subscription_limit", "message": "..." }
```

Some events are about the bot itself and arrive without any subscription,
such as `interaction_created`, `server_joined` (the bot was added to a
server, so subscribe to it), `member_roles_changed` and `session_revoked`.

## Messages and threads

- `message_created` is a new top-level message, including a new Forum post.
- `thread_reply_created` is a reply in a thread or Forum post: every message
  with a `parent_message_id`. It never arrives as `message_created`.
- `message_updated` and `message_deleted` cover both. A thread's root is
  updated when it gets a reply, with its new reply count.

The bot's own messages arrive too. Check `author_id` against `ready.user.id`
to skip them.

## Typing

Show the bot typing in a channel while it works on an answer:

```json
{ "type": "typing", "channel_id": "..." }
```

Add `parent_message_id` to show it in a thread instead.

## Closing

The instance closes a socket when:

- the token is reset, or the bot is deleted, disabled, or bots are turned off
  on the instance. It sends `session_revoked` first, and reconnecting with
  the same token fails;
- a newer socket replaced it (`session_revoked` with `reason: "superseded"`);
- the socket fell too far behind to receive every event. Closing is safer
  than skipping events that might have changed what the bot may see;
- the bot sent far too many commands, with close code `1008`.

## Reconnecting

Subscriptions belong to the socket, and events sent while the bot was away
aren't replayed. To recover:

1. Wait a moment before reconnecting, longer after each failure, up to a
   minute or so. Stop if the token was revoked.
2. Subscribe again after the new `ready`, which also tells you about servers
   and channels that changed meanwhile.
3. Catch up on each channel you care about from the last message you saw:
   `GET /api/channels/{channel_id}/messages?after=<message id>&include_replies=true`.

## What bots don't receive

Bots don't get the events behind people's own experience, such as unread
counts, notifications, read receipts, friends, direct messages and personal
settings.
