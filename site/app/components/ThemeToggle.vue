<script setup lang="ts">
const { theme, toggle } = useTheme();
</script>

<template>
    <button
        type="button"
        class="theme-toggle"
        :aria-label="
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
        "
        @click="toggle"
    >
        <!-- Both icons render; CSS shows the one for the current theme, so a reload never flashes the wrong one. -->
        <svg class="theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
        <svg class="theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path
                d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
        </svg>
    </button>
</template>
