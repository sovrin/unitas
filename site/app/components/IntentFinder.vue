<script setup lang="ts">
import type { CatalogExport } from '~/utils/catalog';

const { status, resume, byWords, rank } = useSemantic();

const query = ref('');
const results = ref<CatalogExport[]>([]);
const suggestions = [
    'comma separated list',
    'operator precedence',
    'keyword ignoring case',
    'any order',
    'capture groups',
    'sum as you parse',
];

// Word results show at once; the model's ranking replaces them when it answers.
let latest = 0;
watch(
    [query, status],
    async ([text]) => {
        const mine = ++latest;
        results.value = byWords(text);
        const ranked = await rank(text);
        if (mine === latest) results.value = ranked;
    },
    { immediate: true },
);

const summary = (description: string) => description.split('\n')[0] ?? '';

onMounted(resume);
</script>

<template>
    <div class="finder">
        <label for="finder-query">Describe what you want to parse</label>
        <input
            id="finder-query"
            v-model="query"
            class="field"
            type="search"
            placeholder="For example: numbers separated by commas"
            autocomplete="off"
        />
        <div class="suggestions">
            <button
                v-for="suggestion in suggestions"
                :key="suggestion"
                type="button"
                class="chip"
                :aria-pressed="query === suggestion"
                @click="query = suggestion"
            >
                {{ suggestion }}
            </button>
        </div>
        <AiSwitch />
        <ol v-if="results.length" class="results">
            <li v-for="item in results" :key="item.name">
                <span class="result-names">
                    <NuxtLink :to="`/api#${item.name}`"
                        ><code>{{ item.name }}</code></NuxtLink
                    >
                    <span class="search-entry">{{ item.entry }}</span>
                </span>
                <span
                    class="result-intent"
                    v-html="renderInline(summary(item.description))"
                />
            </li>
        </ol>
        <p v-else-if="query.trim()" class="empty">
            Nothing matches "{{ query }}". Describe the shape of the input
            instead, like "nested brackets" or "key = value pairs". Whole
            formats such as JSON, CSV and URLs are worked examples in the
            <NuxtLink to="/playground">playground</NuxtLink>.
        </p>
    </div>
</template>
