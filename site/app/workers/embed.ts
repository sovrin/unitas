import {
    AutoConfig,
    AutoModel,
    AutoTokenizer,
    type PreTrainedModel,
    type PreTrainedTokenizer,
} from '@huggingface/transformers';

export type EmbedRequest =
    | { type: 'load'; model: string; dtype: string }
    | { type: 'embed'; id: number; text: string };

export type EmbedReply =
    | { type: 'progress'; loaded: number; total: number }
    | { type: 'ready' }
    | { type: 'vector'; id: number; vector: number[] }
    | { type: 'error'; message: string };

let model: PreTrainedModel | undefined;
let tokenizer: PreTrainedTokenizer | undefined;

const reply = (message: EmbedReply) => postMessage(message);

// Bytes per file, summed across the model, tokenizer and configs.
const files = new Map<string, { loaded: number; total: number }>();
const onProgress = (event: {
    status: string;
    file?: string;
    loaded?: number;
    total?: number;
}) => {
    if (event.status !== 'progress' || !event.file) return;
    files.set(event.file, {
        loaded: event.loaded ?? 0,
        total: event.total ?? 0,
    });
    let loaded = 0;
    let total = 0;
    for (const file of files.values()) {
        loaded += file.loaded;
        total += file.total;
    }
    reply({ type: 'progress', loaded, total });
};

const load = async (id: string, dtype: string) => {
    // Text only: the audio and vision encoders would add 300 MB the site never uses.
    const config = await AutoConfig.from_pretrained(id);
    Object.assign(config, { vision_config: null, audio_config: null });
    const device = 'gpu' in navigator ? 'webgpu' : 'wasm';
    [model, tokenizer] = await Promise.all([
        AutoModel.from_pretrained(id, {
            config,
            device,
            dtype: dtype as 'q4',
            progress_callback: onProgress,
        }),
        AutoTokenizer.from_pretrained(id, { progress_callback: onProgress }),
    ]);
};

onmessage = async ({ data }: MessageEvent<EmbedRequest>) => {
    try {
        if (data.type === 'load') {
            await load(data.model, data.dtype);
            reply({ type: 'ready' });
            return;
        }
        if (!model || !tokenizer) throw new Error('The model is not loaded.');
        const { sentence_embedding } = await model(tokenizer([data.text]));
        reply({
            type: 'vector',
            id: data.id,
            vector: sentence_embedding.tolist()[0],
        });
    } catch (error) {
        reply({ type: 'error', message: String(error) });
    }
};
