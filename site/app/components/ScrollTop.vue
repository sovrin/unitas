<script setup lang="ts">
// Shown once the first screen is out of view; an observer, not a scroll listener.
const sentinel = ref<HTMLElement>();
const shown = ref(false);
let observer: IntersectionObserver | undefined;

onMounted(() => {
    observer = new IntersectionObserver(([entry]) => {
        shown.value = !entry?.isIntersecting;
    });
    if (sentinel.value) observer.observe(sentinel.value);
});
onBeforeUnmount(() => observer?.disconnect());

const toTop = () => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    // Keyboard users carry on from the top of the page, not from the button.
    document
        .querySelector<HTMLElement>('.wordmark')
        ?.focus({ preventScroll: true });
};
</script>

<template>
    <span ref="sentinel" class="top-sentinel" aria-hidden="true" />
    <button
        type="button"
        class="to-top"
        :data-shown="shown || undefined"
        :tabindex="shown ? 0 : -1"
        :aria-hidden="!shown"
        @click="toTop"
    >
        <span class="to-top-chevron" aria-hidden="true" />
        Top
    </button>
</template>
