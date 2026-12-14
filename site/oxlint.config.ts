import { defineConfig } from 'oxlint';

export default defineConfig({
    plugins: ['typescript', 'vue'],
    categories: {
        correctness: 'error',
        suspicious: 'warn',
        pedantic: 'off',
        perf: 'warn',
        style: 'off',
    },
    rules: {
        '@typescript-eslint/consistent-type-imports': 'error',
        '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    },
    env: {
        browser: true,
        builtin: true,
    },
    ignorePatterns: ['.nuxt', '.output', 'node_modules'],
});
