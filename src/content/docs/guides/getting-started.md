---
title: Getting started
description: Create a bot, get its token, add it to a server, and run a first bot that answers a message.
sidebar:
  order: 1
---

A bot is an account your program runs. It joins servers as a member, and
its roles there decide what it can see and do, just like for a person. Your
program signs in as the bot with a token, makes requests to the
[HTTP API](/guides/http-api/), and hears what happens through the
[gateway](/guides/gateway/).

Every hasht instance, the deployment people sign in to, runs its own copy of
the API. Your bot lives on the instance where you created it:
`https://chat.hasht.net` for hasht's hosted service, or your own address if
you host hasht yourself. The examples here use `https://chat.hasht.net`.
Servers, in these docs, are the communities on an instance that a bot
joins.

## Create a bot

1. Open **Settings → Bots** and choose **New bot**.
2. Pick a **username**, which people see when the bot posts or is mentioned,
   and optionally a display name and a description.
3. Decide whether it's **public**. Anyone who manages a server can add a
   public bot with its link; only you can add a private one.

Each account can own a limited number of bots, shown in **Settings → Bots**.
The instance's admins can turn bots off for everyone, or disable a single
bot; either way its token stops working until they turn it back on.

## Get its token

Choose **Generate token** on the bot and confirm with your password or
passkey. The token starts with `cbot_` and is shown once, so copy it
somewhere safe.

The token is the bot's only credential: anyone who has it can act as the bot.
Keep it out of source control and logs. If it leaks, choose **Reset token**.
The old token stops working straight away and every socket using it closes.

Check the token works:

```sh
curl https://chat.hasht.net/api/bots/@me \
  -H "Authorization: Bearer $HASHT_BOT_TOKEN"
```

## Add it to a server

Choose **Copy add link** on the bot. The link looks like
`https://chat.hasht.net/bots/<bot id>/authorize`. Open it, pick a server you
have **Manage Server** permission in, and confirm.

The bot joins with `@everyone` only. Give it roles in the server's settings
for anything more, such as reading private channels or deleting other
people's messages. The usual role hierarchy applies.

## A first bot

This bot answers `!ping` with `pong` in any channel it can read. It needs
Node.js 22 or later, which has `fetch` and `WebSocket` built in.

```js title="ping.mjs"
const SERVER = 'https://chat.hasht.net';
const TOKEN = process.env.HASHT_BOT_TOKEN;

function api(path, body) {
  return fetch(SERVER + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
}

const socket = new WebSocket(SERVER.replace(/^http/, 'ws') + '/api/ws', ['chat.auth', TOKEN]);
const send = (frame) => socket.send(JSON.stringify(frame));
let me;
let heartbeat;

socket.onmessage = async ({ data }) => {
  const frame = JSON.parse(data);
  switch (frame.type) {
    case 'hello':
      heartbeat = setInterval(() => send({ type: 'heartbeat' }), frame.heartbeat_interval_ms);
      break;
    case 'ready':
      me = frame.user.id;
      for (const server of frame.servers) send({ type: 'subscribe_server', server_id: server.id });
      break;
    case 'server_joined':
      send({ type: 'subscribe_server', server_id: frame.server_id });
      break;
    case 'message_created': {
      const { message } = frame;
      if (message.author_id !== me && message.body.trim() === '!ping') {
        await api(`/api/channels/${message.channel_id}/messages`, {
          body: 'pong',
          reply_to_id: message.id,
          client_id: crypto.randomUUID(),
        });
      }
      break;
    }
  }
};

socket.onclose = (event) => {
  clearInterval(heartbeat);
  console.log('gateway closed', event.code, event.reason);
};
```

```sh
HASHT_BOT_TOKEN=cbot_... node ping.mjs
```

A real bot reconnects when the socket closes, and catches up on what it
missed. [The gateway guide](/guides/gateway/#reconnecting) shows how.

## What bots can't do

Bots use a subset of the API, listed in the [reference](/reference/). In
particular, a bot:

- can't send or receive direct messages, have friends, or join voice
  channels;
- can't edit, close or change the icon of someone else's message or post,
  though it can delete one when its roles grant **Manage Messages**;
- has no password, email, passkey or personal settings, and can't use the
  routes people use to manage their account.
