export type Shared = { code: string; input: string };

// base64url, because the router rewrites a decoded hash and would turn
// an encoded `&` or `=` back into a separator.
export const encodeShared = (shared: Shared) =>
    btoa(
        Array.from(new TextEncoder().encode(JSON.stringify(shared)), (byte) =>
            String.fromCharCode(byte),
        ).join(''),
    )
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

/** The shared playground state in `hash`, or undefined when there is none. */
export const decodeShared = (hash: string): Shared | undefined => {
    try {
        const binary = atob(hash.replace(/-/g, '+').replace(/_/g, '/'));
        const shared = JSON.parse(
            new TextDecoder().decode(
                Uint8Array.from(binary, (char) => char.charCodeAt(0)),
            ),
        );

        return typeof shared?.code === 'string' &&
            typeof shared?.input === 'string'
            ? shared
            : undefined;
    } catch {
        return undefined;
    }
};
