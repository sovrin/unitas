import { evaluate } from '../utils/evaluate';

self.addEventListener(
    'message',
    ({ data }: MessageEvent<{ code: string; input: string }>) => {
        self.postMessage(evaluate(data.code, data.input));
    },
);
