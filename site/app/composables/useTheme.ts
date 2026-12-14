export type Theme = 'light' | 'dark';

// The theme lives on <html data-theme>, set before the first paint by the script in nuxt.config.ts.
const read = (): Theme =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export const useTheme = () => {
    const theme = ref<Theme>('light');
    let observer: MutationObserver | undefined;

    onMounted(() => {
        theme.value = read();
        observer = new MutationObserver(() => (theme.value = read()));
        observer.observe(document.documentElement, {
            attributeFilter: ['data-theme'],
        });
    });
    onBeforeUnmount(() => observer?.disconnect());

    const toggle = () => {
        const next: Theme = theme.value === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        // Storage can be blocked; the switch still works for this visit.
        try {
            localStorage.setItem('theme', next);
        } catch {}
    };

    return { theme, toggle };
};
