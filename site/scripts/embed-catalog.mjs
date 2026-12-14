import {
    AutoConfig,
    AutoModel,
    AutoTokenizer,
} from '@huggingface/transformers';
// Embeds every export and cheat-sheet row of the unitas catalog once, so the
// browser only has to embed the query. Rerun after the catalog changes:
// npm run embed
import { readFileSync, writeFileSync } from 'node:fs';

const MODEL = 'onnx-community/embeddinggemma-2-ONNX';
const DTYPE = 'q4';
// EmbeddingGemma 2 is trained to be cut down to 256 dimensions with little loss.
const DIMS = 256;

const catalog = JSON.parse(
    readFileSync(
        new URL('../node_modules/unitas/mcp/catalog.json', import.meta.url),
        'utf8',
    ),
);

const rowsNaming = (name) =>
    catalog.intents
        .filter((row) => row.names.includes(name))
        .map((row) => row.intent);

const exportText = (item) =>
    `title: ${item.name} | text: ${item.description} ${rowsNaming(item.name).join('. ')}`;
const intentText = (row) =>
    `title: ${row.names.join(', ')} | text: ${row.intent}`;

/** Cut to DIMS, renormalise, and pack as signed bytes: 1/127 steps are plenty for ranking. */
const pack = (vectors) => {
    const bytes = new Int8Array(vectors.length * DIMS);
    vectors.forEach((vector, row) => {
        const cut = vector.slice(0, DIMS);
        const length = Math.hypot(...cut);
        cut.forEach(
            (value, i) =>
                (bytes[row * DIMS + i] = Math.round((value / length) * 127)),
        );
    });
    return Buffer.from(bytes.buffer).toString('base64');
};

// The same text-only load as app/workers/embed.ts, so both sides make the same vectors.
const config = await AutoConfig.from_pretrained(MODEL);
config.vision_config = config.audio_config = null;
const model = await AutoModel.from_pretrained(MODEL, { config, dtype: DTYPE });
const tokenizer = await AutoTokenizer.from_pretrained(MODEL);

const embed = async (texts) => {
    const vectors = [];
    for (const text of texts) {
        // oxlint-disable-next-line no-await-in-loop -- one ONNX session, one call at a time
        const { sentence_embedding } = await model(await tokenizer([text]));
        vectors.push(sentence_embedding.tolist()[0]);
    }
    return vectors;
};

const out = {
    model: MODEL,
    dtype: DTYPE,
    dims: DIMS,
    queryPrefix: 'task: search result | query: ',
    exports: {
        keys: catalog.exports.map((item) => item.name),
        vectors: pack(await embed(catalog.exports.map(exportText))),
    },
    intents: {
        keys: catalog.intents.map((row) => row.intent),
        vectors: pack(await embed(catalog.intents.map(intentText))),
    },
};

writeFileSync(
    new URL('../public/embeddings.json', import.meta.url),
    JSON.stringify(out),
);
console.log(
    `embedded ${out.exports.keys.length} exports and ${out.intents.keys.length} rows`,
);
