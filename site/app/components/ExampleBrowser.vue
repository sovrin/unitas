<script setup lang="ts">
// Six on the home page; the playground lists them all.
const FEATURED = [
    'JSON',
    'CSV row',
    'URL',
    'Log line',
    'Commit message',
    'Trace',
];
const shown = examples.filter((item) => FEATURED.includes(item.title));
const selected = ref(0);
// Edits survive switching back and forth between examples.
const inputs = reactive(shown.map((item) => item.input));
const tabs = ref<HTMLButtonElement[]>([]);

const example = computed(() => shown[selected.value]!);
const input = computed({
    get: () => inputs[selected.value]!,
    set: (value: string) => {
        inputs[selected.value] = value;
    },
});
// Fallback height where the box cannot size itself to its content.
const lines = computed(() => example.value.input.split('\n').length);
const outcome = computed(() => evaluate(example.value.code, input.value));
const hues = computed(() => leafHues(example.value.code));
// "Log line" becomes log-line.ts, a name to save the copied code under.
const fileName = (title: string) =>
    `${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}.ts`;
// Our own example by name (with the visitor's input), so the playground runs it without asking.
const link = computed(() => ({
    path: '/playground',
    query: { example: example.value.title, input: input.value },
}));

const select = (index: number) => {
    selected.value = (index + shown.length) % shown.length;
    nextTick(() => tabs.value[selected.value]?.focus());
};

const MOVES: Record<string, number> = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
};

const onKey = (event: KeyboardEvent) => {
    const move = MOVES[event.key];
    if (move) select(selected.value + move);
    else if (event.key === 'Home') select(0);
    else if (event.key === 'End') select(shown.length - 1);
    else return;
    event.preventDefault();
};
</script>

<template>
    <section class="examples" aria-labelledby="examples-title">
        <div class="container">
            <h2 id="examples-title" class="section-title">Examples</h2>
            <div
                class="examples-tabs"
                role="tablist"
                aria-label="Examples"
                @keydown="onKey"
            >
                <button
                    v-for="(item, index) in shown"
                    :id="`example-tab-${index}`"
                    :key="item.title"
                    ref="tabs"
                    type="button"
                    role="tab"
                    class="examples-tab"
                    aria-controls="example-panel"
                    :aria-selected="index === selected"
                    :tabindex="index === selected ? 0 : -1"
                    @click="selected = index"
                >
                    {{ item.title }}
                </button>
            </div>
            <div
                id="example-panel"
                class="examples-panel"
                role="tabpanel"
                :aria-labelledby="`example-tab-${selected}`"
            >
                <div :key="example.title" class="examples-body">
                    <div class="examples-code">
                        <header>
                            <h3>{{ example.title }}</h3>
                            <p
                                v-if="example.description"
                                v-html="renderInline(example.description)"
                            />
                        </header>
                        <CodeFrame
                            :label="fileName(example.title)"
                            :copy="example.code"
                        >
                            <pre><HighlightedCode :code="example.code" :hues="hues" /></pre>
                        </CodeFrame>
                    </div>
                    <div class="examples-io">
                        <!-- The link sits above the result, so it stays put as the result changes size. -->
                        <div class="examples-io-head">
                            <label for="example-input">Input</label>
                            <NuxtLink :to="link" class="button small">
                                Open in playground
                            </NuxtLink>
                        </div>
                        <ParsedField
                            id="example-input"
                            v-model="input"
                            multiline
                            :rows="lines + 1"
                            :outcome="outcome"
                            :hues="hues"
                        />
                        <output
                            for="example-input"
                            class="outcome"
                            :data-kind="outcome.kind"
                        >
                            <pre
                                v-if="outcome.kind === 'value'"
                            ><span class="tok-operator">= </span><HighlightedCode :code="outcome.text" /></pre>
                            <pre v-else>{{ outcome.text }}</pre>
                        </output>
                        <pre v-if="outcome.trace.length" class="trace">{{
                            outcome.trace.join('\n')
                        }}</pre>
                    </div>
                </div>
            </div>
            <p class="examples-more">
                <NuxtLink to="/playground"
                    >{{ examples.length - shown.length }} more in the
                    playground</NuxtLink
                >: .env, SQL, cron, semver, durations and others.
            </p>
        </div>
    </section>
</template>
