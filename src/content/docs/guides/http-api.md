---
title: HTTP API
description: Base URL, authentication, IDs, errors and safe retries.
sidebar:
  order: 2
---

## Requests

Send requests to your instance's address, such as
`https://chat.hasht.net/api/...`, with the bot's token:

```http
GET /api/servers HTTP/1.1
Host: chat.hasht.net
Authorization: Bearer cbot_...
```

- Bodies are JSON (`Content-Type: application/json`), except file uploads,
  which are `multipart/form-data`.
- IDs are UUID strings, such as `0b7e6f1c-2d4a-4c8e-9f3b-5a1d7c2e8b40`.
- Times are RFC 3339 strings in UTC, such as `2026-01-15T09:30:00Z`.
- Fields can be added to responses at any time, so ignore ones you don't
  know.

A bot can only call the routes in the [API reference](/reference/). Any
other route answers `401`, whatever the bot's roles.

## Errors

An error has a status code and a JSON body:

```json
{
  "error": "Slow mode is on",
  "code": "slow_mode",
  "params": { "retry_after_seconds": 4, "slowmode_seconds": 10 }
}
```

- `code` is stable and meant for your program. Match on it rather than on
  `error`, which is written for people and may change. A few older errors
  have only `error`.
- `params` carries details for some errors, such as limits or how long to
  wait.

| Status | Means |
| --- | --- |
| `400` | The request is malformed or breaks a limit, such as a body over 4000 characters. |
| `401` | The token is missing or wrong, was reset, or the bot was disabled. Don't retry with the same token. |
| `403` | The bot's roles don't allow it, or bots can't do it at all, such as editing someone else's message (`bot_moderation_unavailable`). |
| `404` | It doesn't exist, or the bot can't see it. The two look the same on purpose. |
| `409` | It conflicts with the current state. |
| `429` | Rate limited. See [Rate limits](/guides/rate-limits/). |
| `5xx` | Something went wrong on the instance. Retry later, with a backoff. |

## Retrying sends safely

A response can be lost even when the request went through. To retry a send
without posting twice, give it a `client_id`, a UUID you generate once per
message:

```json
{ "body": "Deploy finished", "client_id": "5f0c3c8e-7f4e-4b5f-8f0a-2b6c9d1e4a77" }
```

Sending again with the same `client_id` returns `200` with the message that
was already posted, instead of `201` with a new one.

## Paging through messages

`GET /api/channels/{channel_id}/messages` returns up to 50 top-level
messages, oldest first. Without a cursor it's the newest page.

- `before=<message id>` pages back through older history.
- `after=<message id>` pages forward. Add `include_replies=true` to get
  thread replies as well, which is how a bot catches up after a reconnect.
- `limit` sets the page size, from 1 to 200.

Thread replies are read per thread, with
`GET /api/messages/{message_id}/thread`.
