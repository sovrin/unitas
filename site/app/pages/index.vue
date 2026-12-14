<template>
    <main id="main" tabindex="-1" class="home">
        <section class="hero container">
            <h1 class="hero-title">
                Compose <code class="pill">char(',')</code> and
                <code class="pill">many(digit)</code> into typed grammars.
            </h1>
            <div class="hero-body">
                <div class="hero-copy">
                    <p class="lede">
                        A parser combinator library for TypeScript. When the
                        input is wrong, the error tells you where and why.
                    </p>
                    <div class="actions">
                        <NuxtLink to="/playground" class="button primary"
                            >Open playground</NuxtLink
                        >
                        <NuxtLink to="/api" class="button"
                            >API reference</NuxtLink
                        >
                    </div>
                </div>
                <HeroDemo />
            </div>
        </section>

        <FeatureBento />

        <section class="finder-section">
            <div class="container">
                <h2 class="section-title">Which function do I need?</h2>
                <IntentFinder />
            </div>
        </section>

        <GrammarBuild />

        <ExampleBrowser />

        <section class="cta container">
            <h2>Add it to your project</h2>
            <CodeBlock code="npm install unitas" class="cta-install" />
            <p>
                ESM only, MIT licensed.
                <a href="https://github.com/sovrin/unitas">Source on GitHub</a>
            </p>
        </section>
    </main>
</template>
