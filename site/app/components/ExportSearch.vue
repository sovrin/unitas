<script setup lang="ts">
import type { CatalogExport } from '~/utils/catalog';

const dialog = ref<HTMLDialogElement>();
const field = ref<HTMLInputElement>();
const query = ref('');
const active = ref(0);
// Empty until mounted, when the platform is known.
const shortcut = ref('');

const { status, byWords, rank } = useSemantic();
const results = ref<CatalogExport[]>([]);

// The last exports opened from here, newest first, shown before anything is typed.
const RECENT_KEY = 'unitas:recent-exports';
const RECENT_MAX = 5;
const recent = ref<CatalogExport[]>([]);
const byExportName = new Map(catalogExports.map((item) => [item.name, item]));

const loadRecent = () => {
    try {
        const names: unknown = JSON.parse(
            localStorage.getItem(RECENT_KEY) ?? '[]',
        );
        recent.value = (Array.isArray(names) ? names : [])
            .map((name) => byExportName.get(String(name)))
            .filter((item): item is CatalogExport => item !== undefined);
    } catch {
        recent.value = [];
    }
};

const remember = (item: CatalogExport) => {
    recent.value = [
        item,
        ...recent.value.filter((other) => other !== item),
    ].slice(0, RECENT_MAX);
    localStorage.setItem(
        RECENT_KEY,
        JSON.stringify(recent.value.map(({ name }) => name)),
    );
};

type Group = { label: string; items: CatalogExport[] };

// The exports most grammars are built from, listed while nothing is typed.
const START_HERE = ['parse', 'sequence', 'choice', 'many', 'map'];

// Results grouped by entry point; the group holding the best match comes first.
const groups = computed<Group[]>(() => {
    if (!query.value.trim()) {
        const start = START_HERE.map((name) => byExportName.get(name)).filter(
            (item): item is CatalogExport =>
                item !== undefined && !recent.value.includes(item),
        );
        return [
            { label: 'Recent', items: recent.value },
            { label: 'Start here', items: start },
        ].filter((group) => group.items.length);
    }
    const byEntry = new Map<string, CatalogExport[]>();
    for (const item of results.value) {
        byEntry.set(item.entry, [...(byEntry.get(item.entry) ?? []), item]);
    }
    return [...byEntry].map(([label, items]) => ({ label, items }));
});

// Shown while the field is empty, so the first step is a click, not a blank field.
const SUGGESTIONS = [
    'many',
    'numbers separated by commas',
    'an optional value',
];

const suggest = (text: string) => {
    query.value = text;
    field.value?.focus();
};

// Arrow keys walk the list in the order it is shown.
const shown = computed(() => groups.value.flatMap((group) => group.items));

// A typed name wins: prefix first, then contains.
const byName = (wanted: string) =>
    catalogExports
        .map((item) => {
            const name = item.name.toLowerCase();
            return {
                item,
                score: name.startsWith(wanted)
                    ? 0
                    : name.includes(wanted)
                      ? 1
                      : 2,
            };
        })
        .filter(({ score }) => score < 2)
        .sort((a, b) => a.score - b.score)
        .map(({ item }) => item);

// Then what it does. With AI search on, the list waits for the model's ranking instead of
// showing word matches and reordering a moment later, which made it jump on every letter.
// Word matches still show if the model is slow.
const MODEL_WAIT_MS = 150;
let latest = 0;
watch([query, status], async ([text]) => {
    const mine = ++latest;
    const wanted = text.trim().toLowerCase();
    if (!wanted) {
        results.value = [];
        return;
    }
    const named = byName(wanted);
    const merge = (rest: CatalogExport[]) =>
        [...named, ...rest.filter((item) => !named.includes(item))].slice(0, 8);
    const words = merge(byWords(wanted));
    if (status.value !== 'ready') {
        results.value = words;
        return;
    }
    const slow = setTimeout(() => {
        if (mine === latest) results.value = words;
    }, MODEL_WAIT_MS);
    const ranked = await rank(wanted);
    clearTimeout(slow);
    if (mine === latest) results.value = merge(ranked);
});

// A new query starts at the top of the list, not wherever the last one was scrolled to.
const body = ref<HTMLElement>();
watch(query, () => {
    active.value = 0;
    body.value?.scrollTo({ top: 0 });
});

const open = () => {
    loadRecent();
    active.value = 0;
    dialog.value?.showModal();
    field.value?.select();
};

const close = () => dialog.value?.close();

const choose = async (item: CatalogExport | undefined) => {
    if (!item) return;
    remember(item);
    close();
    await navigateTo({ path: '/api', hash: `#${item.name}` });
};

const move = async (step: number) => {
    const count = shown.value.length;
    if (!count) return;
    active.value = (active.value + step + count) % count;
    await nextTick();
    document
        .getElementById(`option-${shown.value[active.value]?.name}`)
        ?.scrollIntoView({ block: 'nearest' });
};

const onKey = (event: KeyboardEvent) => {
    const typing = (event.target as HTMLElement).closest(
        'input, textarea, [contenteditable]',
    );
    const combo = (event.metaKey || event.ctrlKey) && event.key === 'k';
    if (combo || (event.key === '/' && !typing)) {
        event.preventDefault();
        open();
    }
};

onMounted(() => {
    shortcut.value = /Mac|iPhone|iPad/.test(navigator.userAgent)
        ? '⌘K'
        : 'Ctrl K';
    window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
    <button type="button" class="search-trigger" @click="open">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
        </svg>
        <span class="search-label">Search</span>
        <kbd :class="{ 'shortcut-pending': !shortcut }">{{
            shortcut || 'Ctrl K'
        }}</kbd>
    </button>
    <dialog
        ref="dialog"
        class="search"
        aria-label="Search exports"
        @click.self="close"
    >
        <div class="search-panel">
            <div class="search-head">
                <label for="search-field" class="visually-hidden"
                    >Search exports</label
                >
                <input
                    id="search-field"
                    ref="field"
                    v-model="query"
                    class="search-field"
                    role="combobox"
                    aria-controls="search-results"
                    :aria-expanded="shown.length > 0"
                    :aria-activedescendant="
                        shown[active]
                            ? `option-${shown[active].name}`
                            : undefined
                    "
                    placeholder="A name like many, or what it does"
                    autocomplete="off"
                    spellcheck="false"
                    @keydown.down.prevent="move(1)"
                    @keydown.up.prevent="move(-1)"
                    @keydown.enter.prevent="choose(shown[active])"
                />
                <!-- Esc closes it too; on touch screens the button says so in words. -->
                <button
                    type="button"
                    class="search-close"
                    aria-label="Close search"
                    @click="close"
                >
                    <span class="keyboard-only">esc</span>
                    <span class="touch-only">Close</span>
                </button>
            </div>
            <!-- A fixed height, so typing changes what is listed, not the size of the dialog. -->
            <div ref="body" class="search-body">
                <div v-if="!query.trim()" class="search-empty">
                    <p class="search-hint">
                        Search {{ catalogExports.length }} exports by name or by
                        what they do.
                    </p>
                    <div class="search-suggestions">
                        <button
                            v-for="text in SUGGESTIONS"
                            :key="text"
                            type="button"
                            class="chip"
                            @click="suggest(text)"
                        >
                            {{ text }}
                        </button>
                    </div>
                </div>
                <div
                    v-if="shown.length"
                    id="search-results"
                    role="listbox"
                    class="search-results"
                    :aria-label="
                        query.trim() ? 'Matching exports' : 'Recent exports'
                    "
                >
                    <div
                        v-for="group in groups"
                        :key="group.label"
                        role="group"
                        :aria-labelledby="`group-${group.label}`"
                    >
                        <p :id="`group-${group.label}`" class="search-group">
                            {{ group.label }}
                        </p>
                        <div
                            v-for="item in group.items"
                            :id="`option-${item.name}`"
                            :key="item.name"
                            role="option"
                            class="search-option"
                            :aria-selected="shown.indexOf(item) === active"
                            @mousemove="active = shown.indexOf(item)"
                            @click="choose(item)"
                        >
                            <code>{{ item.name }}</code>
                            <span
                                class="search-desc"
                                v-html="
                                    renderInline(
                                        item.description.split('\n')[0],
                                    )
                                "
                            />
                        </div>
                    </div>
                </div>
                <p v-if="query.trim() && !shown.length" class="search-hint">
                    No export matches "{{ query }}". Try what it should do, like
                    "skip spaces".
                </p>
            </div>
            <AiSwitch compact class="search-ai" />
            <p class="search-keys keyboard-only">
                <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
                <span><kbd>↵</kbd> open</span>
                <span
                    ><kbd>{{ shortcut || 'Ctrl K' }}</kbd> search from
                    anywhere</span
                >
            </p>
        </div>
    </dialog>
</template>
