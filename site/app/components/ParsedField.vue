<script setup lang="ts">
import type { Outcome } from '~/utils/evaluate';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
    outcome?: Outcome;
    hues: Map<string, number>;
    multiline?: boolean;
}>();
const model = defineModel<string>({ required: true });

type Segment = {
    key: string;
    text: string;
    name?: string;
    hue?: number;
    kind: 'span' | 'plain' | 'stop' | 'unread';
};

/**
 * Carries the last result across an edit until the new one arrives, so the
 * colours hold still instead of blinking off: positions after the edit move
 * by its length, a span the edit lands inside grows or shrinks with it.
 */
const adapt = (outcome: Outcome, text: string): Outcome => {
    const old = outcome.input;
    let edit = 0;
    while (edit < old.length && old[edit] === text[edit]) edit++;
    const delta = text.length - old.length;
    const start = (i: number) => (i < edit ? i : Math.max(edit, i + delta));
    const end = (i: number) => (i <= edit ? i : Math.max(edit, i + delta));
    const spans = outcome.spans
        .map((span) => ({
            ...span,
            start: start(span.start),
            end: end(span.end),
        }))
        .filter((span) => span.end > span.start);

    return {
        ...outcome,
        input: text,
        spans,
        at: outcome.at === undefined ? undefined : start(outcome.at),
    };
};

const shown = computed(() => {
    const outcome = props.outcome;
    if (!outcome || outcome.input === model.value) return outcome;
    return adapt(outcome, model.value);
});

const stopAt = computed(() =>
    shown.value?.kind === 'failure' ? shown.value.at : undefined,
);

// A parser can read past the point of failure before failing there (a lookup
// that rejects the word it read); only what was read before it is shown.
const spans = computed(() => {
    const stop = stopAt.value;
    return (shown.value?.spans ?? [])
        .map((span) =>
            stop === undefined
                ? span
                : { ...span, end: Math.min(span.end, stop) },
        )
        .filter((span) => span.end > span.start);
});

const segments = computed<Segment[]>(() => {
    const text = model.value;
    // The trailing space keeps the backdrop as tall as the field, and marks a stop at the end.
    const padded = `${text} `;
    const outcome = shown.value;
    if (!outcome) return [{ key: 'all', text: padded, kind: 'plain' }];

    const stop = stopAt.value;
    const out: Segment[] = [];
    let at = 0;
    const plain = (end: number) => {
        if (end <= at) return;
        const limit = stop === undefined ? end : Math.min(end, stop);
        if (limit > at) {
            out.push({
                key: `p${at}`,
                text: padded.slice(at, limit),
                kind: 'plain',
            });
        }
        if (stop !== undefined && end > stop && at <= stop) {
            out.push({
                key: `s${stop}`,
                text: padded.slice(stop, stop + 1),
                kind: 'stop',
            });
            if (end > stop + 1) {
                out.push({
                    key: `u${stop + 1}`,
                    text: padded.slice(stop + 1, end),
                    kind: 'unread',
                });
            }
        }
        at = end;
    };

    for (const span of spans.value) {
        plain(span.start);
        out.push({
            key: `${span.name}${span.start}-${span.end}`,
            text: padded.slice(span.start, span.end),
            name: span.name,
            hue: props.hues.get(span.name) ?? 0,
            kind: 'span',
        });
        at = span.end;
    }
    plain(padded.length);
    return out;
});

const legend = computed(() => {
    const counts = new Map<string, number>();
    for (const span of spans.value) {
        counts.set(span.name, (counts.get(span.name) ?? 0) + 1);
    }
    return [...counts].map(([name, count]) => ({
        name,
        count,
        hue: props.hues.get(name) ?? 0,
    }));
});

const focus = ref<string>();
const backdrop = ref<HTMLElement>();
const follow = (event: Event) => {
    const field = event.target as HTMLElement;
    if (!backdrop.value) return;
    backdrop.value.scrollTop = field.scrollTop;
    backdrop.value.scrollLeft = field.scrollLeft;
};
</script>

<template>
    <div class="parsed" :data-multiline="multiline || undefined">
        <div class="parsed-box">
            <div
                ref="backdrop"
                class="field mono parsed-backdrop"
                aria-hidden="true"
            >
                <span
                    v-for="segment in segments"
                    :key="segment.key"
                    :class="[
                        `seg-${segment.kind}`,
                        segment.hue !== undefined && `hue-${segment.hue}`,
                        focus && segment.name !== focus && 'seg-dim',
                    ]"
                    >{{ segment.text }}</span
                >
            </div>
            <textarea
                v-if="multiline"
                v-bind="$attrs"
                v-model="model"
                class="field mono parsed-field"
                spellcheck="false"
                @scroll="follow"
            />
            <input
                v-else
                v-bind="$attrs"
                v-model="model"
                class="field mono parsed-field"
                spellcheck="false"
                autocomplete="off"
                @scroll="follow"
                @input="follow"
            />
        </div>
        <ul
            v-if="legend.length"
            class="parse-legend"
            aria-label="What each parser read"
        >
            <li v-for="item in legend" :key="item.name">
                <button
                    type="button"
                    :class="`hue-${item.hue}`"
                    :aria-pressed="focus === item.name"
                    @mouseenter="focus = item.name"
                    @mouseleave="focus = undefined"
                    @focus="focus = item.name"
                    @blur="focus = undefined"
                >
                    <code>{{ item.name }}</code>
                    <span>{{ item.count }}×</span>
                </button>
            </li>
        </ul>
    </div>
</template>
