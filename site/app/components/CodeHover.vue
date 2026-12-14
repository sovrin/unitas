<script setup lang="ts">
import type { CatalogExport } from '~/utils/catalog';

// One card for the whole site: hovering a name in any code block explains it.
type Shown =
    | { kind: 'export'; item: CatalogExport }
    | {
          kind: 'local';
          name: string;
          definition: string;
          type?: string;
          fromSample: boolean;
          madeWith?: CatalogExport;
      };

const shown = ref<Shown>();
const position = ref({ left: 0, top: 0, above: false });
const card = ref<HTMLElement>();
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const byName = new Map(catalogExports.map((item) => [item.name, item]));

const place = (target: HTMLElement) => {
    const box = target.getBoundingClientRect();
    const above = box.bottom + 220 > innerHeight && box.top > 240;
    position.value = {
        left: Math.min(box.left, innerWidth - 16 - 448),
        top: above ? box.top - 8 : box.bottom + 8,
        above,
    };
};

const over = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const target = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-export], [data-def]',
    );
    if (!target) return;
    clearTimeout(hideTimer);
    const exported = target.dataset.export && byName.get(target.dataset.export);
    if (exported) {
        shown.value = { kind: 'export', item: exported };
    } else if (target.dataset.def) {
        shown.value = {
            kind: 'local',
            name: target.dataset.name ?? '',
            definition: target.dataset.def,
            type: target.dataset.type,
            fromSample: target.dataset.typeFrom === 'sample',
            madeWith: builtWith(target.dataset.def),
        };
    } else return;
    place(target);
};

const out = (event: PointerEvent) => {
    if (!(event.target as HTMLElement).closest('[data-export], [data-def]'))
        return;
    hideTimer = setTimeout(() => (shown.value = undefined), 80);
};

const hide = () => (shown.value = undefined);

onMounted(() => {
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    // A card left over a moving page would point at the wrong thing.
    addEventListener('scroll', hide, { passive: true, capture: true });
});
onBeforeUnmount(() => {
    document.removeEventListener('pointerover', over);
    document.removeEventListener('pointerout', out);
    removeEventListener('scroll', hide, { capture: true });
});
</script>

<template>
    <div
        v-if="shown"
        ref="card"
        class="code-hover"
        role="tooltip"
        :data-above="position.above || undefined"
        :style="{ left: `${position.left}px`, top: `${position.top}px` }"
    >
        <template v-if="shown.kind === 'export'">
            <pre><HighlightedCode :code="shown.item.signature" /></pre>
            <!-- eslint-disable-next-line vue/no-v-html -- our own catalog text, escaped by renderInline -->
            <p v-html="renderInline(summaryOf(shown.item))" />
            <p class="code-hover-meta">
                <code>{{ shown.item.entry }}</code>
            </p>
        </template>
        <template v-else>
            <!-- The type first: it answers "what does this give me?" at a glance. -->
            <pre
                v-if="shown.type"
            ><HighlightedCode :code="`const ${shown.name}: ${shown.type}`" /></pre>
            <p v-if="shown.type && shown.fromSample" class="code-hover-meta">
                Type of the values it produced on this example's input
            </p>
            <p class="code-hover-meta">Defined in this example as</p>
            <pre><HighlightedCode :code="shown.definition" /></pre>
            <p v-if="shown.madeWith">
                Made with <code>{{ shown.madeWith.name }}</code>:
                <!-- eslint-disable-next-line vue/no-v-html -- our own catalog text, escaped by renderInline -->
                <span v-html="renderInline(summaryOf(shown.madeWith))" />
            </p>
        </template>
    </div>
</template>
