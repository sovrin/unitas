<script setup lang="ts">
const { version } = useRuntimeConfig().public;
</script>

<template>
    <header class="header">
        <div class="header-pill">
            <NuxtLink to="/" class="wordmark"
                ><img src="/logo.svg" width="22" height="22" alt="" /><span
                    class="wordmark-text"
                    >unitas</span
                ><span class="version">v{{ version }}</span></NuxtLink
            >
            <nav aria-label="Main">
                <NuxtLink to="/api">API</NuxtLink>
                <NuxtLink to="/playground">Playground</NuxtLink>
                <NuxtLink to="/agents">Agents</NuxtLink>
                <a href="https://github.com/sovrin/unitas" class="wide-only"
                    >GitHub</a
                >
            </nav>
            <ExportSearch />
            <ThemeToggle />
        </div>
    </header>
</template>
