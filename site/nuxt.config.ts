import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The version of the unitas the site was built against, shown in the header and footer.
const { version } = JSON.parse(
    readFileSync(
        new URL('./node_modules/unitas/package.json', import.meta.url),
        'utf8',
    ),
) as { version: string };

const SITE_URL = 'https://unitas.sovrin.de';

const DESCRIPTION =
    'A parser combinator library for TypeScript. Build grammars from small typed parsers and get errors with a line and column.';

const THEME_SCRIPT = `(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
        let saved = null;
        try { saved = localStorage.getItem('theme'); } catch {}
        document.documentElement.dataset.theme =
            saved === 'light' || saved === 'dark' ? saved : system.matches ? 'dark' : 'light';
    };
    apply();
    system.addEventListener('change', apply);
})();`;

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
            // Runs before the first paint, so a saved or system dark theme never flashes light.
            script: [{ innerHTML: THEME_SCRIPT, tagPriority: 'critical' }],
            meta: [
                { name: 'description', content: DESCRIPTION },
                { property: 'og:type', content: 'website' },
                { property: 'og:site_name', content: 'unitas' },
                { property: 'og:title', content: 'unitas' },
                { property: 'og:description', content: DESCRIPTION },
                // Made from scripts/og-card.html.
                { property: 'og:image', content: `${SITE_URL}/og.png` },
                { property: 'og:image:width', content: '1200' },
                { property: 'og:image:height', content: '630' },
                {
                    property: 'og:image:alt',
                    content:
                        "Compose char(',') and many(digit) into typed grammars. A parser combinator library for TypeScript.",
                },
                { name: 'twitter:card', content: 'summary_large_image' },
            ],
        },
    },
});
