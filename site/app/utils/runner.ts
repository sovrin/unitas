import type { Outcome } from './evaluate';

const TIMEOUT = 2000;

/**
 * Each runner owns one worker, so a parser that never ends cannot freeze the
 * page. A run resolves `undefined` when a newer run on the same runner
 * replaces it.
 */
export const createRunner = () => {
    let worker: Worker | undefined;
    let pending: ((outcome: Outcome | undefined) => void) | undefined;

    const stop = () => {
        worker?.terminate();
        worker = undefined;
    };

    return (code: string, input: string) =>
        new Promise<Outcome | undefined>((resolve) => {
            if (pending) {
                stop();
                pending(undefined);
            }

            let timer: ReturnType<typeof setTimeout> | undefined;
            const finish = (outcome: Outcome | undefined) => {
                clearTimeout(timer);
                // A fresh worker per run: nothing the code left behind (a timer, a fetch) outlives it.
                stop();
                pending = undefined;
                resolve(outcome);
            };

            pending = finish;
            timer = setTimeout(() => {
                stop();
                finish({
                    kind: 'error',
                    text: `Stopped after ${TIMEOUT / 1000} seconds. A loop that never advances is the usual cause.`,
                    trace: [],
                    input,
                    spans: [],
                });
            }, TIMEOUT);

            worker ??= new Worker(
                new URL('../workers/evaluate.ts', import.meta.url),
                { type: 'module' },
            );
            worker.onmessage = ({ data }: MessageEvent<Outcome>) =>
                finish(data);
            worker.postMessage({ code, input });
        });
};

export const runInWorker = createRunner();
