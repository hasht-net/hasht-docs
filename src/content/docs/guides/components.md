---
title: Buttons and selects
description: Put buttons and selects under a message, and answer the people who use them.
sidebar:
  order: 6
---

A bot can put components under its messages: buttons, and select menus of
options. When someone uses one, the bot hears about it on the
[gateway](/guides/gateway/) and answers within 3 seconds.

## Adding components

Send `components` with a message, or add them later with an edit. They're
laid out in rows:

```json
{
  "body": "Deploy `web` to production?",
  "components": [
    {
      "type": "action_row",
      "components": [
        { "type": "button", "style": "success", "label": "✅ Deploy", "custom_id": "deploy:web" },
        { "type": "button", "style": "secondary", "label": "Cancel", "custom_id": "cancel:web" },
        { "type": "button", "style": "link", "label": "Changes", "url": "https://git.example.com/web/compare" }
      ]
    },
    {
      "type": "action_row",
      "components": [
        {
          "type": "select",
          "custom_id": "region:web",
          "placeholder": "Regions",
          "min_values": 1,
          "max_values": 2,
          "options": [
            { "label": "Europe", "value": "eu", "default": true },
            { "label": "United States", "value": "us" }
          ]
        }
      ]
    }
  ]
}
```

- A message has up to **5 rows**. A row holds 1 to **5 buttons**, or exactly
  one select.
- `custom_id` names the component when someone uses it, so your bot knows
  what to do. It's up to 100 characters and unique within the message. Use it
  to carry what you need, like `deploy:web` above.
- **Buttons** have a `style`: `primary`, `secondary`, `success` or `danger`.
  A `link` button has a `url` instead of a `custom_id`; it just opens the
  link and never reaches the bot. Labels are plain text up to 80 characters,
  and an emoji is simply part of the label.
- **Selects** have 1 to 25 `options`, each with a `label` and a `value` up
  to 100 characters, and an optional `description`. `min_values` and
  `max_values` default to 1; a `min_values` of 0 lets people clear their
  choice.
- `disabled: true` shows a component that can't be used.

To change components later, edit the message. Omitting `components` keeps
them, and `[]` removes them.

## Receiving an interaction

When someone uses a button or select, every socket of the bot receives
`interaction_created`, with no subscription needed:

```json
{
  "type": "interaction_created",
  "interaction": {
    "id": "...",
    "token": "...",
    "kind": "button",
    "custom_id": "deploy:web",
    "values": [],
    "message_id": "...",
    "channel_id": "...",
    "server_id": "...",
    "user": { "id": "...", "username": "sam", "display_name": "Sam" },
    "created_at": "2026-01-15T09:30:00Z",
    "expires_at": "2026-01-15T09:45:00Z"
  }
}
```

For a select, `values` holds the chosen options' values.

The bot needs a connected gateway socket to receive interactions. If it has
none, the click fails straight away for the person.

## Answering

Answer within **3 seconds**, or the person sees that the bot didn't
respond:

```sh
curl https://chat.hasht.net/api/interactions/$INTERACTION_ID/$INTERACTION_TOKEN/callback \
  -H "Content-Type: application/json" \
  -d '{"type": "update_message", "data": {"body": "Deploying `web`…", "components": []}}'
```

The interaction's token in the path is the credential, so this works
without the bot token. Treat the interaction token as a secret: it acts for
the bot. If you do send the bot token as well, it must be this bot's.

| `type` | What it does | Answer |
| --- | --- | --- |
| `deferred_update` | Acknowledges the click and changes nothing yet. Use it when the work takes longer than 3 seconds. | `204` |
| `update_message` | Edits the clicked message with `data`: a new `body`, `embeds` or `components`. What you omit is kept. | `200` with the message |
| `reply` | Posts `data` as a reply to the clicked message, in its thread or Forum post if it has one. It counts against the channel's [send budget](/guides/rate-limits/). | `201` with the message |

Each interaction takes one answer. A second is refused with
`interaction_already_acknowledged`.

## Editing later

For 15 minutes after the click, until `expires_at`, the bot can edit the
clicked message again, for example once slow work finishes:

```sh
curl -X PATCH https://chat.hasht.net/api/interactions/$INTERACTION_ID/$INTERACTION_TOKEN/original \
  -H "Content-Type: application/json" \
  -d '{"body": "Deployed `web` to eu and us."}'
```

This works only after an answer (`interaction_not_acknowledged` before),
and these edits have their own [budget](/guides/rate-limits/).

## When interactions end

An interaction stops working when it expires, and also when the bot's token
is reset, the bot is disabled, or bots are turned off on the instance. Its
routes then answer `unknown_interaction`, as they do for an id or token that
was never valid.
