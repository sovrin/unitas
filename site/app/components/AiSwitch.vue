<script setup lang="ts">
defineProps<{ compact?: boolean }>();

const { status, bytes, progress, failure, enable, disable } = useSemantic();
// The finder and the search dialog can both be on the page.
const stateId = useId();

const megabytes = (value: number) => Math.round(value / 1e6);
// The bar reaches 100% before the model starts: compiling it takes a few more seconds.
const starting = computed(
    () => status.value === 'loading' && progress.value >= 0.999,
);

const toggle = () =>
    status.value === 'off' || status.value === 'error' ? enable() : disable();
</script>

<template>
    <div class="ai-switch" :data-status="status" :class="{ compact }">
        <button
            type="button"
            role="switch"
            class="ai-switch-control"
            :aria-checked="status === 'loading' || status === 'ready'"
            :aria-describedby="stateId"
            @click="toggle"
        >
            <span class="ai-switch-track" aria-hidden="true">
                <span class="ai-switch-thumb" />
            </span>
            <span class="ai-switch-label">AI search</span>
        </button>

        <div :id="stateId" class="ai-switch-state" aria-live="polite">
            <template v-if="status === 'off'">
                <template v-if="compact"
                    >Find functions by meaning. Downloads about 230
                    MB.</template
                >
                <template v-else
                    >Finds functions by meaning, with a model that runs in your
                    browser. Downloads about 230 MB once.</template
                >
            </template>
            <template v-else-if="status === 'loading'">
                <span class="ai-loader" :data-starting="starting">
                    <span
                        class="ai-loader-bar"
                        :style="{ transform: `scaleX(${progress})` }"
                    />
                </span>
                <span v-if="starting">Starting the model</span>
                <span v-else-if="bytes.total"
                    >Downloading {{ megabytes(bytes.loaded) }} of
                    {{ megabytes(bytes.total) }} MB</span
                >
                <span v-else>Preparing the download</span>
            </template>
            <template v-else-if="status === 'ready'">
                <template v-if="compact">On, with EmbeddingGemma 2.</template>
                <template v-else
                    >On, with EmbeddingGemma 2. Turning it off deletes the
                    downloaded model.</template
                >
            </template>
            <template v-else
                >Did not load ({{ failure }}). Word search still
                works.</template
            >
        </div>

        <details class="ai-details">
            <summary>What happens when I turn it on?</summary>
            <dl class="ai-facts">
                <div>
                    <dt>What downloads</dt>
                    <dd>
                        EmbeddingGemma 2, a small AI model by Google, from
                        Hugging Face. About 230 MB, once; your browser keeps it
                        for the next visit. On mobile data, wait for Wi-Fi.
                    </dd>
                </div>
                <div>
                    <dt>Where it runs</dt>
                    <dd>
                        On your device. What you type is never sent to a server,
                        ours or anyone else's.
                    </dd>
                </div>
                <div>
                    <dt>What changes</dt>
                    <dd>
                        Search matches by meaning, not just by words: "sum
                        numbers while parsing" finds <code>fold</code>.
                    </dd>
                </div>
                <div>
                    <dt>How to undo it</dt>
                    <dd>
                        Turn it off and the files are deleted. Until you turn it
                        on, nothing is downloaded.
                    </dd>
                </div>
            </dl>
        </details>
    </div>
</template>
