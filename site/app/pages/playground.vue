<script setup lang="ts">
import type { Outcome } from '~/utils/evaluate';
import type { Example } from '~/utils/examples';

useHead({ title: 'Playground · unitas' });

const blank: Example = {
    title: 'Start blank',
    description: 'One parser and one input: build up from here.',
    code: 'digits',
    input: '42',
};

// The calculator lives in the home page's walkthrough; the playground keeps it too.
const presets = [...examples, calculator, blank];
// shallowRef: a deep ref would wrap the preset in a proxy, and `presets.includes` would miss it.
const current = shallowRef<Example>(presets[0]!);
const code = ref(current.value.code);
const input = ref(current.value.input);
const outcome = ref<Outcome>();
const shared = ref(false);
const shareFailed = ref(false);
// Code from a shared link is someone else's: it runs only once the visitor asks.
const trusted = ref(true);
// Examples that are ours (the presets, and an API example opened from /api) run at once.
const ours = new WeakSet<Example>(presets);
// Ctrl or ⌘ for Mod-Enter, set once the platform is known.
const mod = ref('');
const hues = computed(() => leafHues(code.value));

// A shared link is not one of the presets: list it so the picker can show it.
const options = computed(() =>
    presets.includes(current.value) ? presets : [current.value, ...presets],
);
const edited = computed(
    () =>
        code.value !== current.value.code ||
        input.value !== current.value.input,
);

const run = async () => {
    if (!trusted.value) return;
    const next = await runInWorker(code.value, input.value);
    if (next) outcome.value = next;
};

/** An explicit run (the button, Ctrl+Enter) is the visitor's consent. */
const runNow = () => {
    trusted.value = true;
    run();
};

let timer: ReturnType<typeof setTimeout> | undefined;
watch([code, input], () => {
    clearTimeout(timer);
    timer = setTimeout(run, 300);
});

const load = (example: Example) => {
    trusted.value = ours.has(example);
    // Someone else's code: drop the old result so it is not mistaken for this code's.
    if (!trusted.value) outcome.value = undefined;
    current.value = example;
    code.value = example.code;
    input.value = example.input;
    // The old result stays up until this one replaces it, so nothing jumps.
    clearTimeout(timer);
    run();
};

const pick = (event: Event) => {
    const title = (event.target as HTMLSelectElement).value;
    const example = options.value.find((option) => option.title === title);
    if (!example) return;
    load(example);
    // The address names what is on screen, so a refresh or a bookmark keeps it.
    if (presets.includes(example))
        history.replaceState(
            null,
            '',
            `${location.pathname}?example=${encodeURIComponent(example.title)}`,
        );
};

/** Puts the caret on the character the parser stopped at. */
const showFailure = () => {
    const field = document.getElementById('input') as HTMLTextAreaElement;
    const at = outcome.value?.at ?? 0;
    field.focus();
    field.setSelectionRange(at, Math.min(at + 1, field.value.length));
};

const status = computed(() => {
    if (!trusted.value) return 'Not run yet';
    if (!outcome.value) return 'Running';
    if (outcome.value.kind === 'value') return 'Parsed';
    return outcome.value.kind === 'failure' ? 'Parse failed' : 'Code error';
});

const share = async () => {
    // Path and hash only: a leftover `?example=` would win over the hash on load.
    history.replaceState(
        null,
        '',
        `${location.pathname}#${encodeShared({ code: code.value, input: input.value })}`,
    );
    try {
        await navigator.clipboard.writeText(location.href);
        shared.value = true;
        setTimeout(() => (shared.value = false), 1500);
    } catch {
        // The address bar still holds the link: say so instead of failing silently.
        shareFailed.value = true;
        setTimeout(() => (shareFailed.value = false), 3000);
    }
};

onMounted(() => {
    mod.value = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl';
    // A shared link (the hash) wins: it is exactly what someone sent.
    const saved = decodeShared(location.hash.slice(1));
    if (saved) {
        load({
            title: 'Shared link',
            description: 'Opened from a shared link.',
            ...saved,
        });
        return;
    }
    // /playground?export=name opens that export's own example, which is ours to run.
    const route = useRoute();
    const name = route.query.export;
    const item = catalogExports.find((entry) => entry.name === name);
    const fromApi = item && playgroundExample(item);
    if (fromApi) {
        ours.add(fromApi);
        load(fromApi);
        return;
    }
    // /playground?example=title&input=… opens a preset with the visitor's own input.
    const preset = presets.find((entry) => entry.title === route.query.example);
    if (preset) {
        load(preset);
        if (typeof route.query.input === 'string')
            input.value = route.query.input;
        return;
    }
    run();
});
</script>

<template>
    <main id="main" tabindex="-1" class="playground container">
        <div class="playground-bar">
            <h1>Playground</h1>
            <label class="example-pick">
                <span>Example</span>
                <select :value="current.title" @change="pick">
                    <option
                        v-for="example in options"
                        :key="example.title"
                        :value="example.title"
                    >
                        {{ example.title }}
                    </option>
                </select>
            </label>
        </div>

        <div class="playground-about">
            <p
                v-if="current.description"
                v-html="renderInline(current.description)"
            />
            <button
                v-if="edited"
                type="button"
                class="button small"
                @click="load(current)"
            >
                Reset to the example
            </button>
        </div>

        <div class="playground-grid">
            <section class="playground-edit" aria-labelledby="code-label">
                <h2 id="code-label">Parser</h2>
                <ClientOnly>
                    <CodeEditor
                        v-model="code"
                        labelledby="code-label"
                        describedby="code-help"
                        @run="runNow"
                    />
                    <template #fallback>
                        <pre class="field mono editor-fallback">{{ code }}</pre>
                    </template>
                </ClientOnly>
                <ul id="code-help" class="playground-hints">
                    <li>
                        Every export is in scope; the last line is the parser.
                    </li>
                    <li class="keyboard-only">
                        <kbd>Ctrl</kbd> <kbd>Space</kbd> completes
                    </li>
                    <li class="keyboard-only">
                        <kbd :class="{ 'shortcut-pending': !mod }">{{
                            mod || 'Ctrl'
                        }}</kbd>
                        <kbd>Enter</kbd> runs now
                    </li>
                    <li class="hover-only">Hover a name for its signature</li>
                </ul>
            </section>

            <section class="playground-out" aria-label="Input and result">
                <label for="input">Input</label>
                <ParsedField
                    id="input"
                    v-model="input"
                    multiline
                    :rows="Math.min(input.split('\n').length + 1, 10)"
                    :outcome="outcome"
                    :hues="hues"
                    @keydown.meta.enter.prevent="runNow"
                    @keydown.ctrl.enter.prevent="runNow"
                />

                <div class="playground-out-head">
                    <h2 :data-kind="outcome?.kind ?? 'pending'">
                        {{ status }}
                    </h2>
                    <button
                        v-if="outcome?.kind === 'failure'"
                        type="button"
                        class="button small"
                        @click="showFailure"
                    >
                        Show in input
                    </button>
                    <button type="button" class="button small" @click="share">
                        <span aria-live="polite">{{
                            shared
                                ? 'Link copied'
                                : shareFailed
                                  ? 'Copy the link from the address bar'
                                  : 'Share'
                        }}</span>
                    </button>
                </div>
                <div v-if="!trusted" class="playground-consent" role="note">
                    <p>
                        This link holds code from someone else. Read it first:
                        it runs in your browser when you press Run this code.
                    </p>
                    <button
                        type="button"
                        class="button primary small"
                        @click="runNow"
                    >
                        Run this code
                    </button>
                </div>
                <output
                    v-else
                    for="input"
                    class="outcome"
                    :data-kind="outcome?.kind ?? 'pending'"
                    aria-live="polite"
                >
                    <pre
                        v-if="outcome?.kind === 'value'"
                    ><HighlightedCode :code="outcome.text" /></pre>
                    <pre v-else-if="outcome">{{ outcome.text }}</pre>
                    <span v-else class="skeleton" />
                </output>
                <details
                    v-if="outcome?.trace.length"
                    class="playground-trace"
                    open
                >
                    <summary>Trace ({{ outcome.trace.length }} lines)</summary>
                    <pre class="trace">{{ outcome.trace.join('\n') }}</pre>
                </details>
            </section>
        </div>
    </main>
</template>
