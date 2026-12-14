<script setup lang="ts">
const props = defineProps<{
    code: string;
    hues?: Map<string, number>;
    /** The whole program when `code` is one line of it, so its names resolve. */
    context?: string;
}>();

const tokens = computed(() => {
    const program = props.context ?? props.code;
    const defined = definitions(program);
    return highlight(props.code, props.hues).map((token) => {
        const name = token.text;
        const isExport = /tok-(export|leaf)/.test(token.className);
        // A use of a name the example defines itself, not the definition.
        const isLocal =
            !isExport &&
            defined.has(name) &&
            /tok-(variableName|propertyName)/.test(token.className) &&
            !token.className.includes('tok-definition');
        const inferred = isLocal ? typeOf(program, name) : undefined;
        return {
            ...token,
            hoverExport: isExport ? name : undefined,
            hoverDef: isLocal ? defined.get(name) : undefined,
            hoverType: inferred?.type,
            hoverTypeFrom: inferred?.from,
        };
    });
});
</script>

<template>
    <code
        ><span
            v-for="(token, index) in tokens"
            :key="index"
            :class="token.className || undefined"
            :data-export="token.hoverExport"
            :data-def="token.hoverDef"
            :data-name="token.hoverDef ? token.text : undefined"
            :data-type="token.hoverType"
            :data-type-from="token.hoverTypeFrom"
            >{{ token.text }}</span
        ></code
    >
</template>
