import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The version of the unitas the site was built against, shown in the header and footer.
const { version } = JSON.parse(
    readFileSync(
        new URL('./node_modules/unitas/package.json', import.meta.url),
        'utf8',
    ),
) as { version: string };

export default defineNuxtConfig({
    compatibilityDate: '2026-12-01',
    devtools: { enabled: false },
    // Registers Nuxt's View Transitions plugin; app.viewTransition below turns it on.
    experimental: { viewTransition: true },
    css: [
        '@fontsource-variable/geist',
        '@fontsource-variable/outfit',
        '@fontsource-variable/geist-mono',
        '~/assets/main.css',
    ],
    alias: {
        // unitas ships its catalog without exporting it, so it is read by path.
        '#catalog': fileURLToPath(
            new URL('./node_modules/unitas/mcp/catalog.json', import.meta.url),
        ),
        // The MCP server's find, describe and list, shared with the browser.
        '#mcp-tools': fileURLToPath(
            new URL('./node_modules/unitas/mcp/tools.mjs', import.meta.url),
        ),
    },
    runtimeConfig: { public: { version } },
    app: {
        // Page changes cross-fade through the View Transitions API; browsers without it just swap.
        viewTransition: true,
        head: {
            htmlAttrs: { lang: 'en' },
            title: `unitas v${version}`,
            link: [{ rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
            meta: [
                {
                    name: 'description',
                    content:
                        'A parser combinator library for TypeScript. Build grammars from small typed parsers and get errors with a line and column.',
                },
            ],
        },
    },
});
