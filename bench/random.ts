// mulberry32: a fixed seed gives the same inputs on every run.
export const random = (seed: number) => {
    let state = seed;

    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

export const sizes = [100, 10_000, 1_000_000] as const;
