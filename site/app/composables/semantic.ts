import type { CatalogExport } from '~/utils/catalog';
import type { EmbedReply } from '~/workers/embed';

import { createSearch } from '#mcp-tools';

type Embeddings = {
    model: string;
    dtype: string;
    dims: number;
    queryPrefix: string;
    exports: { keys: string[]; vectors: string };
};

type Status = 'off' | 'loading' | 'ready' | 'error';

const OPT_IN = 'unitas:search-by-meaning';
// Where Transformers.js keeps the files it downloads from huggingface.co.
const CACHE = 'transformers-cache';
const byName = new Map(catalogExports.map((item) => [item.name, item]));
const lexical = createSearch({
    exports: catalogExports,
    intents: catalogIntents,
});

// One model per tab, shared by the finder and the search dialog.
const status = ref<Status>('off');
const bytes = ref({ loaded: 0, total: 0 });
const progress = computed(() =>
    bytes.value.total ? bytes.value.loaded / bytes.value.total : 0,
);
const failure = ref('');
let worker: Worker | undefined;
let table: (Embeddings & { matrix: Int8Array }) | undefined;
const waiting = new Map<number, (vector: number[]) => void>();
let nextId = 0;

const onReply = ({ data }: MessageEvent<EmbedReply>) => {
    if (data.type === 'progress')
        bytes.value = { loaded: data.loaded, total: data.total };
    if (data.type === 'ready') status.value = 'ready';
    if (data.type === 'vector') {
        waiting.get(data.id)?.(data.vector);
        waiting.delete(data.id);
    }
    if (data.type === 'error' && status.value === 'loading') {
        status.value = 'error';
        failure.value = data.message;
    }
};

const enable = async () => {
    if (status.value === 'loading' || status.value === 'ready') return;
    status.value = 'loading';
    bytes.value = { loaded: 0, total: 0 };
    localStorage.setItem(OPT_IN, '1');
    try {
        const response = await fetch('/embeddings.json');
        const data: Embeddings = await response.json();
        const packed = Uint8Array.from(atob(data.exports.vectors), (char) =>
            char.charCodeAt(0),
        );
        table = { ...data, matrix: new Int8Array(packed.buffer) };
    } catch (error) {
        status.value = 'error';
        failure.value = String(error);
        return;
    }
    worker ??= new Worker(new URL('../workers/embed.ts', import.meta.url), {
        type: 'module',
    });
    worker.onmessage = onReply;
    worker.postMessage({
        type: 'load',
        model: table.model,
        dtype: table.dtype,
    });
};

const isCached = async () =>
    'caches' in window &&
    (await (await caches.open(CACHE)).keys()).some(({ url }) =>
        url.endsWith('.onnx_data'),
    );

/** Picks up the model again on a later visit, but only from the cache: never a silent download. */
const resume = async () => {
    if (status.value !== 'off' || !localStorage.getItem(OPT_IN)) return;
    if (await isCached()) enable();
};

/** Stops the model and deletes its files, giving the space back. */
const disable = async () => {
    worker?.terminate();
    worker = undefined;
    table = undefined;
    status.value = 'off';
    localStorage.removeItem(OPT_IN);
    if ('caches' in window) await caches.delete(CACHE);
};

const embed = (text: string) =>
    new Promise<number[]>((resolve) => {
        const id = nextId++;
        waiting.set(id, resolve);
        worker?.postMessage({ type: 'embed', id, text });
    });

/** Exports nearest in meaning: the vector is cut to the stored length and renormalised, as the build did. */
const nearest = async (query: string) => {
    if (!table) return [];
    const { dims, keys, matrix } = { ...table, ...table.exports };
    const vector = (await embed(table.queryPrefix + query)).slice(0, dims);
    const length = Math.hypot(...vector);

    return keys
        .map((key, row) => {
            let score = 0;
            for (let i = 0; i < dims; i++)
                score += vector[i]! * matrix[row * dims + i]!;
            return { key, score: score / length };
        })
        .sort((a, b) => b.score - a.score)
        .map(({ key }) => key);
};

/** Reciprocal rank fusion: neither ranking's raw scores need to be comparable. */
const fuse = (lists: string[][], k = 60) => {
    const scores = new Map<string, number>();
    for (const list of lists)
        list.forEach((key, rank) =>
            scores.set(key, (scores.get(key) ?? 0) + 1 / (k + rank + 1)),
        );
    return [...scores].sort((a, b) => b[1] - a[1]).map(([key]) => key);
};

/** Word matching only: instant, used while the model is off or still thinking. */
const byWords = (query: string, limit = 8): CatalogExport[] =>
    query.trim() ? lexical(query, limit) : [];

/** Word matching fused with the model when it is ready (92% vs 78% first-hit on the MCP eval). */
const rank = async (query: string, limit = 8): Promise<CatalogExport[]> => {
    if (!query.trim()) return [];
    resume();
    const words = lexical(query, 20).map(({ name }) => name);
    if (status.value !== 'ready') return byWords(query, limit);

    return fuse([words, await nearest(query)])
        .slice(0, limit)
        .map((key) => byName.get(key)!);
};

export const useSemantic = () => ({
    status: readonly(status),
    bytes: readonly(bytes),
    progress,
    failure: readonly(failure),
    enable,
    disable,
    resume,
    byWords,
    rank,
});
