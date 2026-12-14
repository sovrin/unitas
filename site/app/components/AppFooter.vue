<script setup lang="ts">
const { version } = useRuntimeConfig().public;
</script>

<template>
    <footer class="footer container">
        <div class="footer-slab">
            <div class="footer-grid">
                <div class="footer-brand">
                    <div class="footer-name">
                        <NuxtLink to="/" class="wordmark"
                            ><img
                                src="/logo.svg"
                                width="28"
                                height="28"
                                alt=""
                            /><span>unitas</span></NuxtLink
                        >
                        <a
                            class="version"
                            href="https://www.npmjs.com/package/unitas?activeTab=versions"
                            :aria-label="`Version ${version} on npm`"
                            >v{{ version }}</a
                        >
                    </div>
                    <p>Composing parsers into a unified whole.</p>
                </div>
                <nav class="footer-col" aria-labelledby="footer-docs">
                    <h2 id="footer-docs">Docs</h2>
                    <ul>
                        <li><NuxtLink to="/api">API reference</NuxtLink></li>
                        <li>
                            <NuxtLink to="/playground">Playground</NuxtLink>
                        </li>
                        <li><NuxtLink to="/agents">Agents</NuxtLink></li>
                    </ul>
                </nav>
                <nav class="footer-col" aria-labelledby="footer-project">
                    <h2 id="footer-project">Project</h2>
                    <ul>
                        <li>
                            <a href="https://github.com/sovrin/unitas"
                                >GitHub</a
                            >
                        </li>
                        <li>
                            <a href="https://www.npmjs.com/package/unitas"
                                >npm</a
                            >
                        </li>
                        <li>
                            <a href="https://github.com/sovrin/unitas/issues"
                                >Issues</a
                            >
                        </li>
                    </ul>
                </nav>
            </div>
            <p class="footer-base">
                <span>MIT licensed.</span>
                <span>ESM only, no dependencies.</span>
            </p>
            <span class="footer-mark" aria-hidden="true">unitas</span>
        </div>
    </footer>
</template>
