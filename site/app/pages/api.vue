<script setup lang="ts">
useHead({ title: 'API reference · unitas' });

const route = useRoute();
const router = useRouter();
const filter = ref(typeof route.query.q === 'string' ? route.query.q : '');

// The filter lives in the URL, so a filtered view can be shared or bookmarked.
watch(filter, (value) => {
    router.replace({ query: value.trim() ? { q: value.trim() } : {} });
});

/** Lower is better: exact name, then name prefix, then name, then description. */
const score = (item: CatalogExport, wanted: string) => {
    const name = item.name.toLowerCase();
    if (name === wanted) return 0;
    if (name.startsWith(wanted)) return 1;
    if (name.includes(wanted)) return 2;
    return item.description.toLowerCase().includes(wanted) ? 3 : undefined;
};

// Unfiltered, Core opens on what a first-timer calls, not on alphabetical order.
const START_HERE = ['parse', 'run', 'grammar'];
const startHere = (name: string) => {
    const at = START_HERE.indexOf(name);
    return at < 0 ? START_HERE.length : at;
};

const groups = computed(() => {
    const wanted = filter.value.trim().toLowerCase();
    const ranked = catalogModules.map((module) => {
        const items = catalogExports
            .filter((item) => item.module === module.key)
            .map((item) => ({
                item,
                rank: wanted ? score(item, wanted) : startHere(item.name),
            }))
            .filter(({ rank }) => rank !== undefined)
            .sort((a, b) => a.rank! - b.rank!);
        return {
            module,
            items: items.map(({ item }) => item),
            best: items[0]?.rank ?? Infinity,
        };
    });

    return ranked
        .filter(({ items }) => items.length > 0)
        .sort((a, b) => (wanted ? a.best - b.best : 0));
});

const paragraphs = (text: string) => text.split(/\n\s*\n/);

// Scrollspy: the entry nearest the top of the screen is the current one.
const active = ref('');
const index = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;

const watchEntries = () => {
    observer?.disconnect();
    const visible = new Set<Element>();
    // Entries land 96px from the top (scroll-margin), so the band starts just below that.
    observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target);
                else visible.delete(entry.target);
            }
            // Of everything in the band, the entry nearest the top is the current one.
            const top = [...visible].sort(
                (a, b) =>
                    a.getBoundingClientRect().top -
                    b.getBoundingClientRect().top,
            )[0];
            if (top) active.value = top.id;
        },
        { rootMargin: '-100px 0px -70% 0px' },
    );
    document
        .querySelectorAll('.entry')
        .forEach((entry) => observer!.observe(entry));
};

onMounted(watchEntries);
watch(groups, () => nextTick(watchEntries));
onBeforeUnmount(() => observer?.disconnect());

// Keep the current name visible in the sidebar without moving the page.
watch(active, (name) => {
    const link = index.value?.querySelector<HTMLElement>(
        `[data-name="${name}"]`,
    );
    const list = index.value;
    if (!link || !list) return;
    const above = link.offsetTop < list.scrollTop;
    const below =
        link.offsetTop + link.offsetHeight > list.scrollTop + list.clientHeight;
    if (above || below) list.scrollTop = link.offsetTop - list.clientHeight / 2;
});
</script>

<template>
    <main id="main" tabindex="-1" class="api container">
        <h1 class="api-title">API reference</h1>

        <aside class="api-side">
            <label for="api-filter">Filter</label>
            <input
                id="api-filter"
                v-model="filter"
                class="field"
                type="search"
                placeholder="Name or description"
                autocomplete="off"
            />
            <nav ref="index" class="api-index" aria-label="Exports">
                <div v-for="{ module, items } in groups" :key="module.key">
                    <a :href="`#${module.key}`" class="api-index-module"
                        >{{ module.title }} <span>{{ items.length }}</span></a
                    >
                    <ul>
                        <li v-for="item in items" :key="item.name">
                            <a
                                :href="`#${item.name}`"
                                :data-name="item.name"
                                :aria-current="
                                    active === item.name
                                        ? 'location'
                                        : undefined
                                "
                                >{{ item.name }}</a
                            >
                        </li>
                    </ul>
                </div>
            </nav>
        </aside>

        <div class="api-main">
            <p v-if="groups.length === 0" class="empty">
                No export matches "{{ filter }}".
            </p>
            <section v-for="{ module, items } in groups" :key="module.key">
                <h2 :id="module.key">{{ module.title }}</h2>
                <p class="api-tagline">
                    <code>{{ module.entry }}</code> {{ module.tagline }}
                </p>
                <article
                    v-for="item in items"
                    :id="item.name"
                    :key="item.name"
                    class="entry"
                >
                    <header class="entry-head">
                        <h3>
                            <a :href="`#${item.name}`">{{ item.name }}</a>
                        </h3>
                        <NuxtLink
                            v-if="playgroundExample(item)"
                            :to="{
                                path: '/playground',
                                query: { export: item.name },
                            }"
                            class="button small"
                            >Try in playground</NuxtLink
                        >
                    </header>
                    <pre
                        class="signature"
                    ><HighlightedCode :code="item.signature" /></pre>
                    <p
                        v-for="(text, at) in paragraphs(item.description)"
                        :key="at"
                        v-html="renderInline(text)"
                    />
                    <CodeFrame
                        v-if="item.example.trim()"
                        :label="item.entry"
                        :copy="item.example.trim()"
                    >
                        <pre
                            class="example"
                        ><HighlightedCode :code="item.example.trim()" /></pre>
                    </CodeFrame>
                </article>
            </section>
        </div>
    </main>
</template>
