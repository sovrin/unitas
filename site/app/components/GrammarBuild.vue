<script setup lang="ts">
const active = ref(0);
const last = buildSteps.length - 1;
const step = computed(() => buildSteps[active.value]!);

const go = (to: number) => {
    active.value = Math.min(Math.max(to, 0), last);
};
</script>

<template>
    <section class="build container" aria-labelledby="build-title">
        <h2 id="build-title" class="section-title">
            A calculator, one parser at a time
        </h2>
        <div class="build-grid">
            <div class="build-story">
                <p class="build-count" aria-live="polite">
                    {{ active + 1 }} / {{ buildSteps.length }}
                </p>
                <!-- The key restarts the fade, so each step reads as new. -->
                <div :key="active" class="build-story-text">
                    <h3>{{ step.title }}</h3>
                    <!-- eslint-disable-next-line vue/no-v-html -- our own copy, escaped by renderInline -->
                    <p v-html="renderInline(step.text)" />
                </div>
                <div class="build-nav">
                    <button
                        type="button"
                        class="button"
                        :disabled="active === 0"
                        @click="go(active - 1)"
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        class="button primary"
                        :disabled="active === last"
                        @click="go(active + 1)"
                    >
                        Next step
                    </button>
                </div>
            </div>
            <div class="build-stage">
                <BuildPanel :step="active" id="build-input" />
            </div>
        </div>
    </section>
</template>
