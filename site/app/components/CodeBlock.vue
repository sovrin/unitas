<script setup lang="ts">
defineProps<{ code: string }>();
</script>

<template>
    <div class="code-block">
        <pre><HighlightedCode :code="code" /></pre>
        <CopyButton :text="code" />
    </div>
</template>
