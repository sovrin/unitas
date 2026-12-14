<script setup lang="ts">
const input = ref(config.input);
const outcome = computed(() => evaluate(config.code, input.value));
const hues = leafHues(config.code);
</script>

<template>
    <div class="demo">
        <pre class="demo-code"><HighlightedCode :code="config.code" /></pre>
        <div class="demo-io">
            <label for="demo-input">Try your own commit message</label>
            <ParsedField
                id="demo-input"
                v-model="input"
                :outcome="outcome"
                :hues="hues"
            />
            <output for="demo-input" class="outcome" :data-kind="outcome.kind">
                <pre
                    v-if="outcome.kind === 'value'"
                ><span class="tok-operator">= </span><HighlightedCode :code="outcome.text" /></pre>
                <pre v-else>{{ outcome.text }}</pre>
            </output>
        </div>
    </div>
</template>
