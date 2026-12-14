<script setup lang="ts">
const props = defineProps<{ text: string }>();
const label = ref('Copy');

const copy = async () => {
    try {
        await navigator.clipboard.writeText(props.text);
        label.value = 'Copied';
    } catch {
        label.value = 'Copy failed';
    }
    setTimeout(() => (label.value = 'Copy'), 1500);
};
</script>

<template>
    <button type="button" class="button small" @click="copy">
        <span aria-live="polite">{{ label }}</span>
    </button>
</template>
