<script setup lang="ts">
const config = keyValue;
const broken = 'mode = strict\nlevel 3\nname = my-site';
const failure = evaluate(config.code, broken).text;
// The example ends in a bare expression; name it for the reader.
const definition = config.code.replace(
    'map(many(pair), Object.fromEntries)',
    'const config = map(many(pair), Object.fromEntries);',
);
const call = `parse(config, \`${broken.replace(/\n/g, '\\n')}\`)`;

const typed = `sequence(
  identifier,
  token('='),
  integer,
)`;
const recursive = `grammar({
  expr: (p) => choice(
    sequence(
      p.expr, char('+'), digits,
    ),
    digits,
  ),
});`;
const mcp = 'claude mcp add unitas -- npx -y -p unitas unitas-mcp';

const counts = catalogModules.map((module) => ({
    entry: module.entry,
    count: catalogExports.filter((item) => item.module === module.key).length,
}));
</script>

<template>
    <section class="bento-section container">
        <h2 class="section-title">What's in the box</h2>
        <div class="bento">
            <article class="cell cell-error">
                <h3>Errors point at the column</h3>
                <p>
                    The error comes from the furthest position any branch got
                    to, not from wherever the parser gave up.
                </p>
                <pre
                    class="cell-code"
                ><HighlightedCode :code="definition" /></pre>
                <pre
                    class="cell-code"
                ><HighlightedCode :code="call" :context="definition" /></pre>
                <pre class="cell-out"><code>{{ failure }}</code></pre>
            </article>
            <article class="cell cell-types">
                <h3>Inferred types</h3>
                <pre class="cell-code"><HighlightedCode :code="typed" /></pre>
                <p class="cell-type">
                    <code>Parser&lt;[string, "=", number]&gt;</code>
                </p>
            </article>
            <article class="cell cell-recursion">
                <h3>Recursion by name</h3>
                <pre
                    class="cell-code"
                ><HighlightedCode :code="recursive" /></pre>
                <p class="cell-note">
                    Left recursion detected in grammar rule "expr" at offset 0.
                </p>
            </article>
            <article class="cell cell-entries">
                <h3>Five entry points, no dependencies</h3>
                <ul>
                    <li v-for="item in counts" :key="item.entry">
                        <code>{{ item.entry }}</code>
                        <span>{{ item.count }}</span>
                    </li>
                </ul>
            </article>
            <article class="cell cell-agents">
                <h3>An MCP server for coding agents</h3>
                <p>
                    It ships with the package. An agent can search the API and
                    test a parser before it writes any code.
                </p>
                <CodeBlock :code="mcp" />
            </article>
        </div>
    </section>
</template>
