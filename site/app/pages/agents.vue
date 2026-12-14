<script setup lang="ts">
useHead({ title: 'Agents · unitas' });

const webmcp = useState('webmcp', () => false);

const tool = ref(mcpTools[0]);
const values = ref<Record<string, string>>({});
const reply = ref<{ ok: boolean; text: string }>();
const busy = ref(false);

const fields = computed(() =>
    Object.entries(tool.value.inputSchema.properties).map(([name, field]) => ({
        name,
        ...field,
        required: tool.value.inputSchema.required?.includes(name) ?? false,
    })),
);

const pick = (next: McpTool) => {
    tool.value = next;
    values.value = {};
    reply.value = undefined;
};

const call = async () => {
    busy.value = true;
    const input = Object.fromEntries(
        Object.entries(values.value)
            .filter(([, value]) => value !== '')
            .map(([name, value]) => [
                name,
                fields.value.find((field) => field.name === name)?.type ===
                'number'
                    ? Number(value)
                    : value,
            ]),
    );
    try {
        reply.value = { ok: true, text: await tool.value.handler(input) };
    } catch (error) {
        reply.value = { ok: false, text: String((error as Error).message) };
    } finally {
        busy.value = false;
    }
};

const install = 'claude mcp add unitas -- npx -y -p unitas unitas-mcp';
</script>

<template>
    <main id="main" tabindex="-1" class="agents container">
        <h1>unitas for agents</h1>
        <p class="lede">
            These are the MCP server's four tools, running in your browser. What
            you see here is the text an agent gets back.
        </p>

        <section class="console" aria-labelledby="console-title">
            <h2 id="console-title" class="visually-hidden">Tool console</h2>
            <div class="tool-picker" role="group" aria-label="Tool">
                <button
                    v-for="item in mcpTools"
                    :key="item.name"
                    type="button"
                    class="chip mono"
                    :aria-pressed="item.name === tool.name"
                    @click="pick(item)"
                >
                    {{ item.name }}
                </button>
            </div>
            <!-- eslint-disable-next-line vue/no-v-html -- our own tool text, escaped by renderInline -->
            <p class="help" v-html="renderInline(tool.description)" />

            <form class="console-form" @submit.prevent="call">
                <div
                    v-for="field in fields"
                    :key="field.name"
                    class="console-field"
                >
                    <label :for="`field-${field.name}`" class="mono">
                        {{ field.name }}
                        <span v-if="!field.required" class="muted"
                            >optional</span
                        >
                    </label>
                    <select
                        v-if="field.enum"
                        :id="`field-${field.name}`"
                        v-model="values[field.name]"
                        class="field"
                    >
                        <option value="">all modules</option>
                        <option v-for="option in field.enum" :key="option">
                            {{ option }}
                        </option>
                    </select>
                    <textarea
                        v-else-if="field.name === 'code'"
                        :id="`field-${field.name}`"
                        v-model="values[field.name]"
                        class="field mono"
                        rows="4"
                        spellcheck="false"
                        :required="field.required"
                        placeholder="separatedBy(integer, char(','))"
                    />
                    <input
                        v-else
                        :id="`field-${field.name}`"
                        v-model="values[field.name]"
                        class="field mono"
                        :type="field.type === 'number' ? 'number' : 'text'"
                        :required="field.required"
                        :placeholder="field.description"
                    />
                </div>
                <button type="submit" class="button primary" :disabled="busy">
                    Call {{ tool.name }}
                </button>
            </form>

            <output
                v-if="reply"
                class="outcome"
                :data-kind="reply.ok ? 'value' : 'error'"
                aria-live="polite"
            >
                <pre>{{ reply.text }}</pre>
            </output>
        </section>

        <section class="agents-setup">
            <div>
                <h2>Claude Code and other MCP clients</h2>
                <p>
                    The server ships inside the package and has no dependencies.
                    Its run tool executes code with your rights, so connect it
                    only to agents you already let run code.
                </p>
                <CodeBlock :code="install" />
            </div>
            <div>
                <h2>Browser agents</h2>
                <p>
                    This site registers the same tools through WebMCP, so an
                    agent in a supporting browser can call them on any page.
                </p>
                <p class="status" :data-on="webmcp">
                    {{
                        webmcp
                            ? 'Registered in this browser.'
                            : 'This browser does not offer WebMCP, so nothing is registered.'
                    }}
                </p>
            </div>
        </section>
    </main>
</template>
