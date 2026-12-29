# hasht developer docs

The source of [docs.hasht.net](https://docs.hasht.net): guides for building
hasht bots, and an API reference generated from the server's OpenAPI spec.

Built with [Starlight](https://starlight.astro.build) and
[starlight-openapi](https://github.com/HiDeoo/starlight-openapi).

## Working on it

```sh
npm ci
npm run dev
```

The reference and the [gateway events](src/content/docs/gateway-events.mdx)
page are read from `https://chat.hasht.net/api/openapi.json` by default. To
build against another copy of the spec, set `HASHT_OPENAPI` to a URL or a
file path:

```sh
HASHT_OPENAPI=./openapi.json npm run dev
```

Guides live in `src/content/docs/guides/`. Fixes are welcome: open an issue
or a pull request.

## License

[MIT](LICENSE).
