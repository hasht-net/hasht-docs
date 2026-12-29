// @ts-check
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';
import { specSource } from './src/spec-source.mjs';

export default defineConfig({
  site: 'https://docs.hasht.net',
  integrations: [
    starlight({
      title: 'hasht developers',
      components: {
        SiteTitle: './src/overrides/SiteTitle.astro',
        ThemeProvider: './src/overrides/ThemeProvider.astro',
        ThemeSelect: './src/overrides/ThemeSelect.astro',
        SocialIcons: './src/overrides/SocialIcons.astro',
      },
      description: 'Build bots for hasht: the HTTP API, the realtime gateway, and interactive messages.',
      favicon: '/favicon.ico',
      customCss: ['./src/styles/theme.css'],
      lastUpdated: false,
      plugins: [
        starlightOpenAPI([
          {
            base: 'reference',
            schema: specSource,
            sidebar: { label: 'API reference', collapsed: false, operations: { badges: true } },
            snippets: {
              operation: {
                clients: { shell: ['curl'], javascript: ['fetch'], python: ['requests'] },
              },
            },
          },
        ]),
      ],
      sidebar: [
        {
          label: 'Guides',
          items: [
            'guides/getting-started',
            'guides/http-api',
            'guides/rate-limits',
            'guides/gateway',
            'guides/messages',
            'guides/components',
          ],
        },
        { label: 'Gateway events', link: '/gateway-events/' },
        ...openAPISidebarGroups,
      ],
    }),
  ],
});
