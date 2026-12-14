<script setup lang="ts">
// A slow teal noise field behind every page. It moves while the top of the page
// is on screen and holds its last frame further down, so the glass below it
// only re-blurs on scroll. It blooms in from the plain page colour on load.

const VERTEX = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

// snoise: 2D simplex noise by Ian McEwan, Ashima Arts (MIT licence).
const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_bg;
uniform vec3 u_colors[3];
uniform float u_strength;
uniform float u_fade;

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                      -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 p = vUv - 0.5;
  p.x *= u_resolution.x / u_resolution.y;
  float t = u_time * 0.015;

  // Each layer is warped by the one before, so the shapes fold into each other.
  float a = snoise(p * 0.65 + vec2(t, -t * 1.4));
  float b = snoise(p * 0.9 + vec2(-t * 0.8, t) + a * 0.3);
  float c = snoise(p * 1.2 + vec2(t * 0.5, -t * 0.9) + b * 0.25);

  vec3 col = u_bg;
  col = mix(col, u_colors[0], smoothstep(-0.1, 0.7, a) * u_strength);
  col = mix(col, u_colors[1], smoothstep(0.0, 0.8, b) * u_strength * 0.8);
  col = mix(col, u_colors[2], smoothstep(0.2, 0.9, c) * u_strength * 0.6);

  // Fade back to the page colour at the edges, so the canvas has no visible border.
  float edge = smoothstep(0.85, 0.2, length(p * vec2(0.7, 1.1)));
  col = mix(u_bg, col, edge * u_fade);

  // The grain is a full-resolution CSS layer on top: drawn here, it would be scaled up with the rest.

  gl_FragColor = vec4(col, 1.0);
}`;

type Palette = {
    bg: string;
    colors: [string, string, string];
    strength: number;
};

// The site's teal, deep on both themes. On light, the hero's lede uses the primary text colour to stay readable over it.
const DARK: Palette = {
    bg: '#0c0c0e',
    colors: ['#115e59', '#0f766e', '#2dd4bf'],
    strength: 0.75,
};
const LIGHT: Palette = {
    bg: '#fafafa',
    colors: ['#5eead4', '#2dd4bf', '#14b8a6'],
    strength: 0.85,
};

// The noise is soft, so a quarter of the pixels looks the same once scaled up.
const SCALE = 0.35;
const FRAME_MS = 1000 / 30;
const FADE_MS = 3500;

const rgb = (hex: string) =>
    [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const canvas = ref<HTMLCanvasElement>();
const { theme } = useTheme();
// The first screen of the page: the shader moves while it is in view.
const top = ref<HTMLElement>();
const running = ref(false);
let stop = () => {};

// Film grain like the reference: every device pixel brightened or darkened by a
// small random amount. Made once as a tile, so it costs nothing per frame.
const GRAIN_TILE = 256;
const GRAIN_STRENGTH = 0.035;
const grain = ref<Record<string, string>>({});

const makeGrain = () => {
    const tile = document.createElement('canvas');
    tile.width = GRAIN_TILE;
    tile.height = GRAIN_TILE;
    const context = tile.getContext('2d');
    if (!context) return;
    const pixels = context.createImageData(GRAIN_TILE, GRAIN_TILE);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const shade = Math.random() < 0.5 ? 0 : 255;
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade;
        pixels.data[i + 3] = Math.random() * GRAIN_STRENGTH * 255;
    }
    context.putImageData(pixels, 0, 0);
    // One tile pixel per screen pixel, so the grain stays sharp on high-density displays.
    grain.value = {
        '--grain': `url(${tile.toDataURL()})`,
        '--grain-size': `${GRAIN_TILE / devicePixelRatio}px`,
    };
};

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
};

const start = (element: HTMLCanvasElement) => {
    const gl = element.getContext('webgl', { antialias: false, alpha: false });
    // No WebGL: the page keeps its plain background colour.
    if (!gl) return;

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    const paint = () => {
        const palette = theme.value === 'dark' ? DARK : LIGHT;
        gl.uniform3fv(uniform('u_bg'), rgb(palette.bg));
        gl.uniform3fv(uniform('u_colors'), palette.colors.flatMap(rgb));
        gl.uniform1f(uniform('u_strength'), palette.strength);
    };

    // Setting a canvas size clears it, so only do it when the size really changed.
    const resize = () => {
        const width = Math.max(1, Math.round(element.clientWidth * SCALE));
        const height = Math.max(1, Math.round(element.clientHeight * SCALE));
        if (width === element.width && height === element.height) return false;
        element.width = width;
        element.height = height;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uniform('u_resolution'), width, height);
        return true;
    };

    // Starts at a random moment, so a reload does not always show the same shapes.
    const offset = Math.random() * 1000;
    // How much of the first screen is still in view, 0 to 1: the share of full speed.
    let speed = 1;
    let frame = 0;
    let last = 0;
    // Time only runs while it animates, so pausing holds the frame on screen.
    let clock = 0;
    const born = performance.now();

    // 0 to 1 over the first seconds, eased; reduced motion starts at full colour.
    const fade = () => {
        if (still.matches) return 1;
        const f = Math.min(1, (performance.now() - born) / FADE_MS);
        return f * f * (3 - 2 * f);
    };
    // Reduced motion, top of the page scrolled away or a hidden tab: hold still.
    const moving = () => !still.matches && speed > 0 && !document.hidden;

    const draw = () => {
        gl.uniform1f(uniform('u_time'), offset + clock);
        gl.uniform1f(uniform('u_fade'), fade());
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        if (now - last < FRAME_MS) return;
        // A long gap (the first frame, a resumed tab) counts as one frame.
        if (moving()) clock += (Math.min(now - last, 100) / 1000) * speed;
        last = now;
        draw();
        // The fade-in finishes even when it is not moving; then it stops drawing.
        if (!moving() && fade() >= 1) cancelAnimationFrame(frame);
    };
    const update = () => {
        cancelAnimationFrame(frame);
        if (moving() || fade() < 1) frame = requestAnimationFrame(loop);
        else draw();
    };

    const onScheme = () => {
        paint();
        update();
    };
    // A resized canvas is blank until drawn: draw now, not on the next throttled frame, or it flashes black.
    const sizes = new ResizeObserver(() => {
        if (resize()) draw();
        update();
    });
    // Reports in 5% steps, so the speed eases down as the page scrolls, without a scroll listener.
    const seen = new IntersectionObserver(
        ([entry]) => {
            speed = entry?.isIntersecting ? entry.intersectionRatio : 0;
            update();
        },
        { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );

    paint();
    resize();
    sizes.observe(element);
    if (top.value) seen.observe(top.value);
    const stopTheme = watch(theme, onScheme);
    still.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    // Drawn before it is shown, so the first visible frame is the page colour, never a blank canvas.
    draw();
    running.value = true;
    update();

    stop = () => {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        seen.disconnect();
        stopTheme();
        still.removeEventListener('change', update);
        document.removeEventListener('visibilitychange', update);
    };
};

onMounted(() => {
    makeGrain();
    if (canvas.value) start(canvas.value);
});
onBeforeUnmount(() => stop());
</script>

<template>
    <!-- A box stretches to its insets; a canvas would keep its own pixel size. -->
    <div
        class="page-shader"
        :style="grain"
        :data-running="running || undefined"
        aria-hidden="true"
    >
        <canvas ref="canvas" />
    </div>
    <span ref="top" class="top-sentinel" aria-hidden="true" />
</template>
