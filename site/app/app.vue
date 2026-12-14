<script setup lang="ts">
const route = useRoute();
</script>

<template>
    <!-- The teal field is the home hero's moment; the other pages stay plain. -->
    <PageShader v-if="route.path === '/'" />
    <a href="#main" class="skip-link">Skip to content</a>
    <AppHeader />
    <NuxtPage />
    <AppFooter />
    <ScrollTop />
    <CodeHover />
</template>
