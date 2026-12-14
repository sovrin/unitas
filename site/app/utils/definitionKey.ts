/**
 * A short stable key for one named definition (FNV-1a), shared by the type script
 * and the site. Whitespace is collapsed, so a reformatted copy still matches.
 */
export const definitionKey = (name: string, definition: string) => {
    const text = `${name}\u0000${definition.replace(/\s+/g, ' ').trim()}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
};
