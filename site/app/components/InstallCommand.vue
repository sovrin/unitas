<script setup lang="ts">
// The install line, in whichever package manager the reader uses.
const MANAGERS = {
    npm: 'npm install unitas',
    pnpm: 'pnpm add unitas',
    yarn: 'yarn add unitas',
    bun: 'bun add unitas',
} as const;

type Manager = keyof typeof MANAGERS;

const managers = Object.keys(MANAGERS) as Manager[];
const manager = ref<Manager>('npm');
const command = computed(() => MANAGERS[manager.value]);
</script>

<template>
    <div class="install">
        <div class="install-head">
            <div
                class="install-managers"
                role="group"
                aria-label="Package manager"
            >
                <button
                    v-for="name in managers"
                    :key="name"
                    type="button"
                    class="install-manager"
                    :aria-pressed="manager === name"
                    @click="manager = name"
                >
                    {{ name }}
                </button>
            </div>
            <CopyButton :text="command" class="code-frame-copy" />
        </div>
        <pre
            class="install-command"
        ><span class="install-prompt" aria-hidden="true">$</span><code>{{ command }}</code></pre>
    </div>
</template>
