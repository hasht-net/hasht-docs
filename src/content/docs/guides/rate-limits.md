---
title: Rate limits
description: The bot's request budgets, the headers that report them, and how to back off.
sidebar:
  order: 3
---

Budgets belong to the bot account and refill continuously. Rotating the bot's
token does not reset its budgets.

| Budget | Burst | Refills | Counts |
| --- | --- | --- | --- |
| Global | 50 | 50 a second | Authenticated HTTP requests and gateway connection attempts. |
| Send | 5 | 1 a second | Messages sent to one channel. Thread and Forum replies count against their channel. |
| Reactions | 4 | 4 a second | Adding and removing reactions, across all channels. |
| Follow-ups | 5 | 1 a second | Edits after answering an [interaction](/guides/components/#editing-later). |

Some routes have limits of their own as well. For example, **slow mode** in a
channel applies to bots too.

## Headers

Responses that report a bot budget use these headers:

| Header | Value |
| --- | --- |
| `X-RateLimit-Limit` | The budget's size. |
| `X-RateLimit-Remaining` | Requests left right now. |
| `X-RateLimit-Reset-After` | Seconds until it's full again, such as `1.250`. |
| `X-RateLimit-Reset` | When it's full again, in Unix seconds. |
| `X-RateLimit-Bucket` | Which budget this is. Requests with the same bucket share it. |

## When you're limited

A limited request answers `429` with a `Retry-After` header in whole
seconds. Wait that long, then retry. Over one of the bot's budgets, the body
says exactly how long:

```json
{
  "code": "rate_limited",
  "error": "You are being rate limited.",
  "message": "You are being rate limited.",
  "retry_after": 0.82,
  "global": false
}
```

- `retry_after` is in seconds, with a fraction.
- `global` is `true` when the global budget ran out, so every route is
  waiting, not only this one.

A route's own limit answers with a normal [error](/guides/http-api/#errors)
instead, whose `code` names it, such as `slow_mode`. When it knows the wait,
it's in `params.retry_after_seconds` and `Retry-After`.

A client that keeps failing to authenticate can hit a separate limit by IP
address. For REST bot tokens, this can return the `rate_limited` JSON above
with `global: false` and no `X-RateLimit-Bucket`. Other authentication limits
may return plain text. Check the token before retrying, and respect `Retry-After`
if it is present.

Every operation in the [reference](/reference/) lists what its `429` can
look like.
