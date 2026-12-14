<script setup lang="ts">
import type { CompletionContext } from '@codemirror/autocomplete';

import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { syntaxHighlighting } from '@codemirror/language';
import {
    Decoration,
    EditorView,
    hoverTooltip,
    keymap,
    ViewPlugin,
    type DecorationSet,
    type ViewUpdate,
} from '@codemirror/view';
import { classHighlighter } from '@lezer/highlight';
import { basicSetup } from 'codemirror';

import type { CatalogExport } from '~/utils/catalog';
import type { InferredType } from '~/utils/exampleTypes';

const props = defineProps<{ labelledby: string; describedby?: string }>();
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ run: [] }>();

const host = ref<HTMLElement>();
let view: EditorView | undefined;

const byName = new Map(catalogExports.map((item) => [item.name, item]));

const kind = (item: CatalogExport) => {
    if (item.signature.startsWith('new ')) return 'class';
    return item.signature.startsWith(item.name) ? 'function' : 'variable';
};

/** Signature, first sentence and a link: shown by completions and on hover. */
const exportInfo = (item: CatalogExport) => {
    const box = document.createElement('div');
    box.className = 'cm-export-info';
    const signature = document.createElement('pre');
    signature.textContent = item.signature;
    const summary = document.createElement('p');
    summary.innerHTML = renderInline(item.description.split('\n\n')[0]);
    const link = document.createElement('a');
    link.href = `/api#${item.name}`;
    link.target = '_blank';
    link.textContent = `${item.name} in the API reference`;
    box.append(signature, summary, link);
    return box;
};

const options = catalogExports.map((item) => ({
    label: item.name,
    type: kind(item),
    detail: item.entry,
    info: () => exportInfo(item),
}));

const completeExports = (context: CompletionContext) => {
    const word = context.matchBefore(/[\w$]+/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    // `foo.bar` is a property, not an export.
    if (context.state.sliceDoc(word.from - 1, word.from) === '.') return null;

    return { from: word.from, options, validFor: /^[\w$]*$/ };
};

/** The definition of a name the code defines itself, and the export it is made with. */
const localInfo = (definition: string, inferred?: InferredType, name = '') => {
    const box = document.createElement('div');
    box.className = 'cm-export-info';
    if (inferred) {
        const type = document.createElement('pre');
        type.textContent = `const ${name}: ${inferred.type}`;
        box.append(type);
        if (inferred.from === 'sample') {
            const note = document.createElement('p');
            note.textContent =
                "Type of the values it produced on this example's input";
            box.append(note);
        }
    }
    const source = document.createElement('pre');
    source.textContent = definition;
    box.append(source);
    const made = builtWith(definition);
    if (made) {
        const note = document.createElement('p');
        note.innerHTML = `Made with <code>${made.name}</code>: ${renderInline(summaryOf(made))}`;
        box.append(note);
    }
    return box;
};

const hoverExport = hoverTooltip((editor, pos) => {
    const word = editor.state.wordAt(pos);
    if (!word) return null;
    const name = editor.state.sliceDoc(word.from, word.to);
    const code = editor.state.doc.toString();
    const definition = definitions(code).get(name);
    const item = byName.get(name);
    // A name the code defines wins over an export of the same name.
    const dom = definition
        ? localInfo(definition, typeOf(code, name), name)
        : item && exportInfo(item);
    if (!dom) return null;

    return {
        pos: word.from,
        end: word.to,
        above: true,
        create: () => ({ dom }),
    };
});

const leafMarks = (editor: EditorView): DecorationSet => {
    const code = editor.state.doc.toString();
    const hues = leafHues(code);
    const locals = localNames(code);
    const marks = [...code.matchAll(/[A-Za-z_$][\w$]*/g)].flatMap((match) => {
        const hue = hues.get(match[0]);
        const exported = exportNames.has(match[0]) && !locals.has(match[0]);
        if (!exported || code[match.index - 1] === '.') return [];
        return [
            Decoration.mark({
                class: hue === undefined ? 'tok-export' : `tok-leaf hue-${hue}`,
            }).range(match.index, match.index + match[0].length),
        ];
    });
    return Decoration.set(marks);
};

// Same colours as the input's parse map, so a name and what it read match.
const leafColours = ViewPlugin.fromClass(
    class {
        decorations: DecorationSet;
        constructor(editor: EditorView) {
            this.decorations = leafMarks(editor);
        }
        update(update: ViewUpdate) {
            if (update.docChanged) this.decorations = leafMarks(update.view);
        }
    },
    { decorations: (plugin) => plugin.decorations },
);

// Colours come from the page's variables, so light and dark both follow.
const theme = EditorView.theme({
    '&': {
        border: '1px solid var(--line)',
        borderRadius: 'var(--radius)',
        background: 'var(--bg)',
        color: 'var(--text)',
        fontSize: '0.9rem',
    },
    '&.cm-focused': {
        outline: '2px solid var(--accent)',
        outlineOffset: '2px',
    },
    '.cm-scroller': {
        // Shorter on phones, so the result is not a screen and a half away.
        minHeight: 'min(18rem, 40dvh)',
        fontFamily: 'var(--mono)',
        lineHeight: '1.55',
    },
    '.cm-content': { caretColor: 'var(--text)', padding: '0.75rem 0' },
    '.cm-cursor': { borderLeftColor: 'var(--text)' },
    '.cm-gutters': {
        border: 'none',
        borderRadius: 'var(--radius) 0 0 var(--radius)',
        background: 'var(--surface)',
        color: 'var(--muted)',
    },
    '.cm-activeLine': {
        background: 'color-mix(in srgb, var(--accent) 5%, transparent)',
    },
    '.cm-activeLineGutter': { background: 'transparent', color: 'var(--text)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
        background: 'color-mix(in srgb, var(--accent) 22%, transparent)',
    },
    '.cm-tooltip': {
        border: '1px solid var(--line)',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--bg)',
        color: 'var(--text)',
        boxShadow:
            '0 12px 32px color-mix(in srgb, var(--text) 14%, transparent)',
    },
    '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--mono)' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
        background: 'var(--tint)',
        color: 'var(--text)',
    },
    '.cm-completionDetail': { color: 'var(--muted)', fontStyle: 'normal' },
    '.cm-completionMatchedText': {
        textDecoration: 'none',
        color: 'var(--accent)',
    },
});

onMounted(() => {
    view = new EditorView({
        doc: model.value,
        parent: host.value,
        extensions: [
            keymap.of([
                {
                    key: 'Mod-Enter',
                    run: () => {
                        emit('run');
                        return true;
                    },
                },
            ]),
            basicSetup,
            javascript(),
            javascriptLanguage.data.of({ autocomplete: completeExports }),
            hoverExport,
            syntaxHighlighting(classHighlighter),
            leafColours,
            theme,
            EditorView.contentAttributes.of({
                'aria-labelledby': props.labelledby,
                ...(props.describedby
                    ? { 'aria-describedby': props.describedby }
                    : {}),
            }),
            EditorView.updateListener.of((update) => {
                if (update.docChanged)
                    model.value = update.state.doc.toString();
            }),
        ],
    });
});

// Examples and shared links replace the text from outside.
watch(model, (text) => {
    if (view && text !== view.state.doc.toString()) {
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: text },
        });
    }
});

onBeforeUnmount(() => view?.destroy());
</script>

<template>
    <div ref="host" class="code-editor" />
</template>
