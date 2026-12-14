<script setup lang="ts">
const props = defineProps<{ step: number; id: string }>();

const lines = computed(() => linesAt(props.step));
// Each arriving line's place among the arrivals, for the top-down stagger.
const orders = computed(() => {
    let count = 0;
    return lines.value.map((line) =>
        line.state === 'new' ? Math.min(count++, 8) : 0,
    );
});
const input = ref(buildSteps[props.step]?.input ?? '');
// Each step brings its own sample; the reader can still edit it.
watch(
    () => props.step,
    (step) => (input.value = buildSteps[step]?.input ?? ''),
);

const code = ref<HTMLElement>();
// Wait for the line motion to settle: 180ms fold + 8 × 40ms stagger + 360ms open.
const SETTLE_MS = 180 + 8 * 40 + 360;
let settling: ReturnType<typeof setTimeout> | undefined;

const reveal = (still: boolean) => {
    const pre = code.value;
    const first = lines.value.findIndex(({ state }) => state === 'new');
    if (!pre || first < 0) return;
    const above = lines.value
        .slice(0, first)
        .filter(({ state }) => state !== 'hidden').length;
    const lineHeight = parseFloat(getComputedStyle(pre).lineHeight);
    pre.scrollTo({
        top: Math.max(0, (above - 1) * lineHeight),
        behavior: still ? 'auto' : 'smooth',
    });
};

// The pinned panel's code may scroll: bring this step's first new line into view.
watch(
    () => props.step,
    () => {
        clearTimeout(settling);
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        settling = setTimeout(() => reveal(still), still ? 0 : SETTLE_MS);
    },
);

onBeforeUnmount(() => clearTimeout(settling));
const program = computed(() => codeAt(props.step));
const outcome = computed(() => evaluate(program.value, input.value));
</script>

<template>
    <div class="build-panel">
        <CodeFrame label="calculator.ts" :copy="program">
            <pre ref="code" class="build-code"><code><div
            v-for="(line, index) in lines"
            :key="index"
            class="build-line"
            :data-state="line.state"
            :style="{ '--order': orders[index] }"
        ><span><HighlightedCode v-if="line.text" :code="line.text" :hues="buildHues" :context="program" /><template v-else>&#8203;</template></span></div></code></pre>
        </CodeFrame>
        <div class="build-io">
            <label :for="id">Input</label>
            <ParsedField
                :id="id"
                v-model="input"
                :outcome="outcome"
                :hues="buildHues"
            />
            <output :for="id" class="outcome" :data-kind="outcome.kind">
                <pre
                    v-if="outcome.kind === 'value'"
                ><span class="tok-operator">= </span><HighlightedCode :code="outcome.text" /></pre>
                <pre v-else>{{ outcome.text }}</pre>
            </output>
        </div>
    </div>
</template>
