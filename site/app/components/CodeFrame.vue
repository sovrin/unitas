<script setup lang="ts">
// A code block's header: what the code is, and a button to copy it.
defineProps<{ copy: string; label?: string }>();
</script>

<template>
    <div class="code-frame">
        <div class="code-frame-head">
            <span class="code-frame-label">{{ label }}</span>
            <CopyButton :text="copy" class="code-frame-copy" />
        </div>
        <slot />
    </div>
</template>
