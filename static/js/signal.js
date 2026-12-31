// Signal: one particle field that rebuilds itself as each project.
// Raw WebGL 2, no dependencies. Used by the home film, project cards and page headers.
(() => {
'use strict';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const compact = window.matchMedia('(max-width: 760px)');
const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const smooth = (low, high, value) => {
    const x = clamp((value - low) / (high - low));
    return x * x * (3 - 2 * x);
};
const rgb = hex => [16, 8, 0].map(shift => ((hex >> shift) & 255) / 255);

/* ---------- Shapes: every sampler returns [x, y, z, tone] in a box about 2 units tall ---------- */

const R = Math.random;
const spread = amount => (R() - .5) * 2 * amount;
const gauss = () => (R() + R() + R() + R() - 2) * .7;
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

function pixels(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.fillStyle = context.strokeStyle = '#f00';
    draw(context, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    const found = [];
    for (let i = 0; i < width * height; i++) {
        if (data[i * 4 + 3] > 110) found.push(i % width, Math.floor(i / width), data[i * 4 + 2] / 255);
    }
    // Red ink is tone 0, blue ink is tone 1.
    return () => {
        const at = Math.floor(R() * found.length / 3) * 3;
        return [(found[at] + R()) / width * 2 - 1, 1 - (found[at + 1] + R()) / height * 2, found[at + 2]];
    };
}

function boxEdge(w, h, d) {
    const at = [spread(w), spread(h), spread(d)];
    const free = Math.floor(R() * 3);
    [w, h, d].forEach((half, axis) => { if (axis !== free) at[axis] = R() < .5 ? half : -half; });
    return at;
}

function segment(a, b, jitter = .008) {
    const t = R();
    return a.map((value, axis) => lerp(value, b[axis], t) + spread(jitter));
}

function ball(radius) {
    const phi = Math.acos(2 * R() - 1), theta = R() * TAU;
    return [radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta)];
}

const makers = {
    seed: () => () => [...ball(.055 * R()), R()],

    name() {
        const pick = pixels(1500, 900, (ctx, w) => {
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ['MUHAMMAD', 'AHMED', 'NAEEM'].forEach((line, row) => {
                ctx.font = '800 300px Manrope, Arial, sans-serif';
                const size = Math.min(318, 300 * w * .97 / ctx.measureText(line).width);
                ctx.font = `800 ${size}px Manrope, Arial, sans-serif`;
                ctx.fillStyle = row === 1 ? '#00f' : '#f00';
                ctx.fillText(line, w / 2, 158 + row * 292);
            });
        });
        return () => { const [x, y, tone] = pick(); return [x, y * .6, spread(.035), tone * .8 + R() * .2]; };
    },

    // An eye inside a detection frame. It follows the visitor and blinks.
    eye: () => () => {
        const part = R();
        if (part < .56) {
            const fibre = Math.floor(R() * 130), a = (fibre + spread(.3)) / 130 * TAU;
            const inner = .19 + hash(fibre) * .05, r = inner + (.47 - inner) * Math.pow(R(), .8);
            const crypt = Math.abs(Math.sin(fibre * 1.7 + r * 21));
            return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r) * .32 - .1, clamp(1.25 - r * 2.3 + crypt * .25)];
        }
        if (part < .64) { const a = R() * TAU, r = .485 + gauss() * .014; return [Math.cos(a) * r, Math.sin(a) * r, .17, .05]; }
        if (part < .66) { const [x, y] = ball(.045); return [x + .15, y + .17, .36, 1]; }
        const x = spread(1.15), open = Math.pow(1 - (x / 1.15) ** 2, .72);
        if (part < .78) return [x, open * .66 + gauss() * .016, .12 * open, .55];
        if (part < .83) return [x * .97, open * .62 + .17 + gauss() * .01, .04, .15];
        if (part < .91) return [x, -open * .5 + gauss() * .012, .1 * open, .35];
        if (part < .95) { const y = lerp(-.5, .66, R()) * open; return [x, y, -.02, 0]; }
        const side = R() < .5 ? -1 : 1, level = R() < .5 ? -1 : 1, along = R() * .26;
        return R() < .5 ? [side * (1.36 - along), level * .98, .1, 1] : [side * 1.36, level * (.98 - along), .1, 1];
    },

    // A hotel at night: lit rooms, floor slabs, a podium and its street reflection.
    tower() {
        const w = .46, d = .3, floors = 15, columns = 7;
        const sign = pixels(400, 90, ctx => {
            ctx.font = '800 84px Manrope, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('HOTEL', 200, 76);
        });
        return () => {
            const part = R();
            if (part < .56) {
                const front = R() < .68, side = R() < .5 ? -1 : 1;
                let floor, column;
                do {
                    floor = Math.floor(R() * floors);
                    column = Math.floor(R() * columns);
                } while (hash(floor + side * 31, column + front * 17) < .42 && R() < .93);
                const u = ((column + .5 + spread(.3)) / columns) * 2 - 1;
                const y = -.72 + (floor + .5 + spread(.27)) / floors * 1.5;
                return front ? [u * w, y, side * d, .75 + R() * .25] : [side * w, y, u * d, .7 + R() * .3];
            }
            if (part < .76) {
                const floor = Math.floor(R() * (floors + 1));
                const flat = R() < w / (w + d);
                const edge = R() < .5 ? -1 : 1;
                const y = -.72 + floor / floors * 1.5;
                return flat ? [spread(w), y, edge * d, 0] : [edge * w, y, spread(d), 0];
            }
            if (part < .82) return [(R() < .5 ? -1 : 1) * w, -.72 + R() * 1.5, (R() < .5 ? -1 : 1) * d, .1];
            if (part < .88) { const [x, y, z] = boxEdge(.78, .1, .5); return [x, y - .84, z, .15]; }
            if (part < .93) { const [x, y] = sign(); return [x * .4, .9 + y * .09, d, 1]; }
            const r = .5 + R() * 1.1, a = R() * TAU;
            return [Math.cos(a) * r, -.95, Math.sin(a) * r, R() * .5];
        };
    },

    // Money over time: ledger bars with a trend line threaded above them.
    chart() {
        const values = [.34, .52, .44, .72, .62, .95, .86, 1.24, 1.52];
        const x = index => -1.04 + index * .26;
        return () => {
            const part = R();
            const i = Math.floor(Math.sqrt(R()) * values.length);
            if (part < .5) {
                const [a, b, c] = boxEdge(.085, values[i] / 2, .085);
                return [x(i) + a, b + values[i] / 2 - .85, c, .1];
            }
            if (part < .72) return [x(i) + spread(.085), R() * values[i] - .85, R() < .5 ? .085 : -.085, .3];
            if (part < .86) {
                const k = Math.floor(R() * (values.length - 1));
                return [...segment([x(k), values[k] - .7, 0], [x(k + 1), values[k + 1] - .7, 0], .012), 1];
            }
            if (part < .92) {
                const k = Math.floor(R() * values.length), [a, b, c] = ball(.042);
                return [x(k) + a, values[k] - .7 + b, c, 1];
            }
            const line = Math.round(spread(6)) / 6;
            return R() < .5 ? [spread(1.25), -.86, line * .6, 0] : [line * 1.25, -.86, spread(.6), 0];
        };
    },

    // Caught mail: an envelope with a strike sealed over it.
    envelope() {
        const w = 1.05, h = .68;
        return () => {
            const part = R();
            if (part < .24) { const [x, y, z] = boxEdge(w, h, .09); return [x, y, z, 0]; }
            if (part < .4) return [...segment([(R() < .5 ? -1 : 1) * w, h, .1], [0, -.08, .13], .012), .1];
            if (part < .47) return [...segment([(R() < .5 ? -1 : 1) * w, -h, .1], [(R() < .5 ? -1 : 1) * .3, .06, .1]), 0];
            if (part < .64) return [spread(w), spread(h), .09, 0];
            if (part < .9) {
                const way = R() < .5 ? 1 : -1, along = spread(.42), across = spread(.075);
                return [(along + across) * .8, (along - across) * way * .8, .3 + spread(.06), 1];
            }
            const a = R() * TAU, r = .56 + spread(.018);
            return [Math.cos(a) * r, Math.sin(a) * r, .3, .9];
        };
    },

    // A program between braces, extruded.
    code() {
        const pick = pixels(900, 680, ctx => {
            ctx.font = '700 610px Manrope, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#00f';
            ctx.fillText('{', 130, 530);
            ctx.fillText('}', 770, 530);
            ctx.fillStyle = '#f00';
            [[0, 200, 0], [50, 250, 1], [50, 150, 0], [100, 220, 0], [100, 130, 1], [50, 190, 0], [0, 110, 0]]
                .forEach(([indent, length, accent], row) => {
                    ctx.fillStyle = accent ? '#00f' : '#f00';
                    ctx.fillRect(278 + indent, 120 + row * 66, length, 24);
                });
        });
        return () => { const [x, y, tone] = pick(); return [x * 1.2, y * .92, R() < .8 ? (R() < .6 ? .12 : -.12) : spread(.12), tone]; };
    },

    // A cryptex: letter rings on a cylinder, with the solved row facing the viewer.
    cipher() {
        const word = 'CIPHER', perRing = 11, radius = .58;
        const glyphs = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter => pixels(64, 64, ctx => {
            ctx.font = '800 58px Manrope, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(letter, 32, 53);
        }));
        return () => {
            const part = R();
            if (part < .74) {
                const ring = Math.floor(R() * word.length);
                const solved = R() < .24;
                const slot = solved ? 0 : 1 + Math.floor(R() * (perRing - 1));
                const letter = solved ? word.charCodeAt(ring) - 65 : Math.floor(hash(ring + 3, slot) * 26);
                const [u, v] = glyphs[letter]();
                const angle = slot / perRing * TAU + v * .22;
                const r = radius + (solved ? .05 : 0);
                return [-.9 + ring * .36 + u * .125, Math.sin(angle) * r, Math.cos(angle) * r, solved ? 1 : .12];
            }
            if (part < .92) {
                const a = R() * TAU;
                return [-1.08 + Math.floor(R() * 7) * .36, Math.sin(a) * radius, Math.cos(a) * radius, 0];
            }
            const a = R() * TAU, side = R() < .5 ? -1 : 1, r = .7 * Math.sqrt(R());
            return [side * (1.13 + R() * .07), Math.sin(a) * r, Math.cos(a) * r, .3];
        };
    },

    // The 28 by 28 input grid a digit classifier sees, with ink raised off the page.
    digit() {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 28;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.lineWidth = 3.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(13.6, 9, 4.7, -2.7, 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(13.4, 18.9, 5.4, -1.5, 2.65);
        ctx.stroke();
        const data = ctx.getImageData(0, 0, 28, 28).data;
        const ink = [];
        for (let i = 0; i < 784; i++) if (data[i * 4 + 3] > 20) ink.push([i % 28, Math.floor(i / 28), data[i * 4 + 3] / 255]);
        const cell = 2 / 28;
        const place = (column, row) => [(column - 13.5) * cell, (13.5 - row) * cell];
        return () => {
            if (R() < .8) {
                const [column, row, value] = ink[Math.floor(R() * ink.length)];
                const [x, y] = place(column, row);
                const half = cell * .41, depth = value * .17;
                if (R() < .66) return [x + spread(half), y + spread(half), depth, .5 + value * .5];
                const [a, b, c] = boxEdge(half, half, depth);
                return [x + a, y + b, c, value * .5];
            }
            const [x, y] = place(Math.floor(R() * 28), Math.floor(R() * 28));
            const [a, b] = boxEdge(cell * .41, cell * .41, 0);
            return [x + a, y + b, -.17, 0];
        };
    },

    // A listening voice: a breathing sphere inside a ring of sound levels.
    voice: () => () => {
        if (R() < .62) {
            const y = Math.round(spread(17)) / 18, a = R() * TAU, r = Math.sqrt(1 - y * y) * .62;
            return [Math.cos(a) * r, y * .62, Math.sin(a) * r, .1 + Math.abs(y) * .35];
        }
        const bar = Math.floor(R() * 96), a = bar / 96 * TAU;
        const reach = .06 + .3 * Math.abs(Math.sin(bar * .39) * Math.cos(bar * .13)) + .1 * hash(bar);
        const r = .82 + R() * reach;
        return [Math.cos(a) * r + spread(.007), Math.sin(a) * r + spread(.007), spread(.02), .65 + (r - .82)];
    },

    // Taste as a graph: one reader in the middle, clusters of things they may like.
    graph() {
        const hubs = Array.from({ length: 8 }, (_, i) => {
            const y = 1 - (i + .5) / 4, r = Math.sqrt(1 - y * y), a = i * 2.4;
            return [Math.cos(a) * r * .8, y * .8, Math.sin(a) * r * .8];
        });
        const leaves = hubs.flatMap((hub, h) => Array.from({ length: 8 }, () => ({
            at: ball(.2 + R() * .14).map((value, axis) => value + hub[axis]), hub: h,
        })));
        return () => {
            const part = R();
            if (part < .15) return [...ball(.15), 1];
            if (part < .33) return [...segment([0, 0, 0], hubs[Math.floor(R() * hubs.length)], .006), .8];
            if (part < .5) { const hub = hubs[Math.floor(R() * hubs.length)]; return [...ball(.066).map((v, i) => v + hub[i]), .9]; }
            const leaf = leaves[Math.floor(R() * leaves.length)];
            if (part < .75) return [...segment(hubs[leaf.hub], leaf.at, .004), .2];
            return [...ball(.026).map((v, i) => v + leaf.at[i]), .1];
        };
    },

    // A front page: the left half holds, the right half tears itself apart.
    news() {
        const pick = pixels(620, 800, ctx => {
            ctx.lineWidth = 6;
            ctx.strokeRect(10, 10, 600, 780);
            ctx.textAlign = 'center';
            ctx.font = '800 178px Manrope, Arial, sans-serif';
            ctx.fillText('NEWS', 310, 172);
            ctx.fillRect(40, 204, 540, 9);
            ctx.fillRect(40, 238, 330, 205);
            for (let row = 0; row < 7; row++) ctx.fillRect(394, 240 + row * 31, row === 6 ? 110 : 186, 13);
            for (let row = 0; row < 9; row++) {
                for (let column = 0; column < 3; column++) ctx.fillRect(40 + column * 186, 478 + row * 32, row === 8 ? 100 : 168, 12);
            }
        });
        return () => {
            let [x, y] = pick();
            x *= .78;
            const tear = smooth(-.06, .55, x);
            const strip = Math.floor(y * 12);
            const shift = tear * (hash(strip) - .25) * .62;
            const loose = R() < tear * .45 ? R() * 1.1 : 0;
            return [x + shift + loose * R(), y + loose * spread(.35), spread(.02) + tear * spread(.2) + loose * spread(.6), tear > .02 ? .45 + tear * .55 : 0];
        };
    },

    knot: () => () => {
        const t = R() * TAU, a = R() * TAU, r = .1 * Math.sqrt(R());
        const wave = 2 + Math.cos(3 * t);
        return [Math.cos(2 * t) * wave * .33 + Math.cos(a) * r, Math.sin(2 * t) * wave * .33 + Math.sin(a) * r, Math.sin(3 * t) * .33 + spread(.06), (Math.sin(t * 3) + 1) / 2];
    },

    // Folded cortex in two hemispheres, cerebellum and stem.
    brain: () => () => {
        const part = R();
        if (part < .09) { const [x, y, z] = ball(1); const fold = Math.abs(Math.sin(y * 34)); return [x * .4, y * .2 - .5 + spread(.004), z * .27 - .62, fold > .5 ? .8 : .1]; }
        if (part < .12) { const a = R() * TAU, t = R(); return [Math.cos(a) * .1, -.4 - t * .5, Math.sin(a) * .1 - .32 - t * .12, .2]; }
        for (;;) {
            let [x, y, z] = ball(1);
            const side = x < 0 ? -1 : 1;
            const wx = x * 5.2 + side * 3, wy = y * 5.6, wz = z * 6.4;
            const warp = Math.sin(wy * 1.1 + Math.sin(wz * .9) * 1.7 + wx) + Math.sin(wz * 1.25 + Math.cos(wx * 1.4) * 1.9) * .9;
            // Broad raised folds with narrow dark grooves between them.
            const ridge = smooth(.12, .62, Math.abs(Math.sin(warp * 1.9)));
            if (R() > ridge * .97 + .03) continue;
            const lift = .94 + ridge * .09;
            const under = y < -.35 ? lerp(1, .55, (-.35 - y) / .65) : 1;
            x = side * (.035 + Math.abs(x) * .66) * lift;
            return [x, y * .72 * under * lift + .1, z * .98 * lift, ridge];
        }
    },

    // Accretion disc (tone under .5, orbiting) and lensed light (tone 1).
    hole: () => () => {
        if (R() < .7) {
            const r = .66 + Math.pow(R(), 1.7) * 1.55, a = R() * TAU;
            return [Math.cos(a) * r, gauss() * .025 * r, Math.sin(a) * r, .49 * Math.exp(-(r - .66) * 1.5)];
        }
        const a = R() * TAU, r = .61 + Math.pow(R(), 3) * .2;
        return [Math.cos(a) * r, Math.sin(a) * r, spread(.02), 1];
    },
};

// c: two tones, turn: resting yaw, sway: how far it swings, reach: half width in shape units.
const looks = {
    seed:     { c: [0xff7a33, 0xffffff], size: 1, gain: .5 },
    name:     { c: [0xffe9dc, 0xff5b1f], sway: .16, size: 2, reach: 1.06, kind: 1, wide: true, gain: 1.75, grain: 1.55 },
    eye:      { c: [0x2f7fa6, 0xffa25a], sway: .16, size: 1.55, reach: 1.42, kind: 12, gain: 1.45 },
    tower:    { c: [0x3f7fb0, 0xffb347], turn: .55, sway: .35, tilt: .1, size: 1.48, reach: 1, solid: .72, kind: 2, gain: 1.25 },
    chart:    { c: [0x1f8f7a, 0xd8ff5a], turn: -.4, sway: .32, tilt: .14, size: 1.45, reach: 1.25, kind: 3 },
    envelope: { c: [0xc9d6e4, 0xff2e3d], turn: .3, sway: .4, size: 1.4, reach: 1.1, kind: 4 },
    code:     { c: [0x7ea2ff, 0xff8a3c], turn: -.35, sway: .4, size: 1.35, reach: 1.25, kind: 5, gain: 1.2 },
    cipher:   { c: [0xa06a2a, 0xfff0b8], turn: .28, sway: .3, tilt: .12, size: 1.45, reach: 1.62, kind: 6, solid: .85, gain: 1.35 },
    digit:    { c: [0x2e5fd0, 0xeaf4ff], turn: -.38, sway: .26, tilt: .1, size: 1.4, reach: 1.05, kind: 7, gain: 1.3 },
    voice:    { c: [0x1fa7c9, 0xffffff], sway: .5, size: 1.4, reach: 1.25, kind: 8, solid: .45, gain: 1.3 },
    graph:    { c: [0xd0479f, 0xffd9a0], sway: .9, size: 1.45, reach: 1.15, kind: 9 },
    news:     { c: [0xe9e4da, 0xff3b24], turn: .2, sway: .22, size: 1.4, reach: 1.2, kind: 10, gain: 1.3 },
    knot:     { c: [0x2fa39a, 0xff7a3c], sway: .7, size: 1.5, reach: 1.1, kind: 11 },
    brain:    { c: [0x1d4a63, 0xffb088], turn: 1.8, sway: .32, tilt: .12, size: 1.6, reach: 1.22, solid: 1, kind: 11, gain: 1.7 },
    hole:     { c: [0xff4a12, 0xffe2b8], tilt: .24, size: 1.42, reach: 1.35, swirl: 1, kind: 13, gain: 1.5 },
};

/* ---------- Renderer ---------- */

const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 s;
uniform vec2 view, offset, swirl, kind, gaze;
uniform vec3 a0, a1, b0, b1;
uniform vec4 pointer, pulse;
uniform float solid, stage, time, size, yaw, tilt, bang, scatter, grain, gain, rush, style, travel;
out vec4 tint;
out float blur;
const float DEPTH = 4.2, LENS = 2.1;
mat2 turn(float angle) { return mat2(cos(angle), sin(angle), -sin(angle), cos(angle)); }
float bell(float x, float sharp) { return exp(-x * x * sharp); }
float noise1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Every object keeps doing its own job after it has formed.
vec3 alive(vec4 p, int kind, out float lit) {
    vec3 q = p.xyz;
    lit = 1.;
    if (kind == 1) {                         // name: light sweeps across the letters
        lit = .82 + 1.5 * bell(q.x + q.y * .5 + 1.9 - mod(time * .85, 5.2), 16.);
    } else if (kind == 2) {                  // hotel: rooms switch on and off, a lift climbs
        if (p.w > .65) {
            float room = floor((q.y + .72) * 10.) * 7. + floor(q.x * 7.6) + sign(q.z) * 40.;
            lit = .25 + 1.1 * step(.3, noise1(room + floor(time * .45 + noise1(room) * 3.)));
        }
        lit += 1.6 * bell(q.y + .72 - abs(mod(time * .22, 2.) - 1.) * 1.5, 900.) * step(.4, q.x);
    } else if (kind == 3) {                  // finance: the market moves
        float bar = p.w > .9 ? (q.x + 1.04) / .26 : floor((q.x + 1.17) / .26);
        q.y = -.85 + (q.y + .85) * (1. + .16 * sin(time * 1.5 + bar * .9) * step(-.84, q.y));
        lit = .85 + step(.9, p.w) * 1.8 * bell(q.x + 1.2 - mod(time * .8, 3.), 30.);
    } else if (kind == 4) {                  // spam: the cross slams down and the letter recoils
        float beat = mod(time, 4.2), away = exp(-beat * 5.5), knock = exp(-beat * 5.) * sin(beat * 34.) * smoothstep(.0, .12, beat);
        if (q.z > .2) { q.z += away * 1.6; q.xy *= 1. + away * .9; lit = 1. + 1.4 * exp(-beat * 2.4); }
        else q.xy = turn(knock * .11) * q.xy - vec2(0., knock * .07);
    } else if (kind == 5) {                  // code: lines type themselves
        if (abs(q.x) < .6 && abs(q.y) < .75) {
            float row = floor((.66 - q.y) / .17), typed = mod(time * 1.5, 12.);
            float cursor = typed - row - (q.x + .5) * .85;
            lit = .1 + smoothstep(0., .04, cursor) * 1.0 + 2.2 * bell(cursor - .04, 160.);
        } else lit = .9 + .25 * sin(time * 2.);
    } else if (kind == 6) {                  // cipher: rings spin, then lock one after another
        float ring = floor((q.x + 1.08) / .36), clock = mod(time, 9.), lock = 1.4 + ring * .7;
        if (ring >= 0. && ring < 6.) {
            float left = 1. - smoothstep(0., lock, clock);
            q.yz = turn(left * 6.28318 * (1. + mod(ring, 3.)) * (mod(ring, 2.) * 2. - 1.)) * q.yz;
            lit = 1. + step(.9, p.w) * 1.9 * exp(-max(0., clock - lock) * 1.6) * step(lock, clock);
        }
    } else if (kind == 7) {                  // digit: the classifier reads the page
        float scan = bell(q.y - 1.25 + mod(time * .62, 3.1), 46.);
        lit = .8 + scan * 2.2;
        q.z += scan * .16 * step(.05, p.w);
    } else if (kind == 8) {                  // voice: speech runs around the ring
        float around = atan(q.y, q.x), far = length(q.xy);
        float talk = .55 + .45 * sin(time * 1.1) * sin(time * .37 + 1.);
        if (p.w > .6) q.xy *= 1. + (far - .82) * talk * (1.1 * sin(around * 9. + time * 6.) + .8 * sin(around * 4. - time * 4.));
        else q *= 1. + talk * (.07 * sin(around * 5. + time * 3.1) * sin(around * 3. - time * 2.3) + .05 * sin(q.y * 9. - time * 4.));
        lit = .85 + talk * .4;
    } else if (kind == 9) {                  // recommendations: signals leave the reader
        float r = length(q);
        lit = .7 + 1.9 * bell(r - mod(time * .55, 1.7), 60.) + .5 * bell(r, 30.);
        q *= 1. + .03 * sin(time * 1.4 + r * 6.);
    } else if (kind == 10) {                 // fake news: the false half keeps coming apart
        float loose = max(0., p.w - .45);
        float pull = .5 - .5 * cos(time * .8);
        q += loose * pull * vec3(.75, sin(q.y * 9. + time) * .5, .9 * cos(q.y * 13.));
        lit = 1. + loose * pull * .8;
    } else if (kind == 11) {                 // brain: thoughts fire across the cortex
        float a = sin(dot(q, vec3(2.1, 3.3, 1.6)) - time * 1.5), b = sin(dot(q, vec3(-2.7, 1.2, 2.9)) - time * 1.15 + 2.);
        lit = .8 + 2. * pow(max(a, 0.), 14.) + 1.7 * pow(max(b, 0.), 14.);
    } else if (kind == 12) {                 // eye: watches, dilates, blinks
        if (abs(q.x) < 1.2 && abs(q.y) < .86) {
            float r = length(q.xy);
            if (r < .56 && q.z > .1) {
                float wide = .5 + .5 * sin(time * .7);
                q.xy *= 1. + (wide - .5) * .5 * smoothstep(.47, .18, r) * step(r, .48);
                q.xy += gaze * vec2(.3, .13);
                q.z += dot(q.xy, gaze) * .12;
                float lid = pow(max(0., 1. - pow(q.x / 1.15, 2.)), .72);
                lit = step(q.y, lid * .66) * step(-lid * .5, q.y);
            }
            float shut = exp(-pow((fract(time / 5.3) - .5) * 42., 2.));
            q.y = mix(q.y, -.12 + q.y * .06, shut);
        } else {
            q.xy *= 1. + .035 * sin(time * 2.2);
            lit = .7 + .6 * step(.35, fract(time * .8));
        }
    } else if (kind == 13 && p.w < .5) {     // black hole: the disc orbits
        q.xz = turn(time * .75 / pow(max(length(q.xz), .3), 1.5)) * q.xz;
    }
    return q;
}
void main() {
    float local = clamp((stage * 1.45 - s.x * .45), 0., 1.);
    local = local * local * (3. - 2. * local);
    float litA, litB;
    vec3 fromA = alive(a, int(kind.x), litA), toB = alive(b, int(kind.y), litB);
    vec3 p = mix(fromA, toB, local);
    float lit = mix(litA, litB, local);
    float flight = sin(3.14159 * local);
    vec3 way = normalize(s.xyz - .5);
    vec3 flow = sin(p.yzx * 2.7 + way * 2.4 + time * .5) + .5 * sin(p.zxy * 5.3 - time * .7 + s.w * 6.);
    p += flow * (flight * (style < .5 ? .42 : .16) + scatter * .8) + way * scatter * 1.5 * s.y;
    if (style > .5 && style < 1.5) {         // pulled into a vortex
        p.xz = turn(flight * 4.2 * (1.3 - .5 * length(p.xz))) * p.xz;
        p.xz *= 1. - flight * .45;
        p.y += flight * (s.y - .5) * 1.5;
    } else if (style > 1.5) {                // sheared apart in slabs
        float slab = floor(p.y * 7.);
        p.x += flight * (noise1(slab) - .5) * 3.4;
        p.z += flight * (noise1(slab + 9.) - .5) * 2.2;
    }
    p += way * flight * bang * (1. + s.y * 2.6);
    p += .006 * sin(time * 1.7 + s.xyz * 50.);
    float c = cos(yaw), n = sin(yaw), d = cos(tilt), m = sin(tilt);
    p.xz = mat2(c, -n, n, c) * p.xz;
    p.yz = mat2(d, m, -m, d) * p.yz;
    float hole = mix(swirl.x, swirl.y, local);
    float hidden = hole * step(length(p.xy), .59) * step(p.z, 0.);
    hidden = 1. - (1. - hidden) * mix(1., smoothstep(-.1, .2, p.z), solid);
    p *= size;
    p.xy += offset;
    // Fast scrolling drags a wake out of the object.
    p.y += rush * s.y * s.y * .75;
    p.z += abs(rush) * (s.z - .4) * .7;
    bool dust = s.w > .975;
    if (dust) {
        vec3 room = vec3(view.x / view.y * 2.6, 2.6, 2.9);
        p = (fract(s.xyz * 7.13 + vec3(time * .006, time * .011 * (.4 + s.x) + travel * (.12 + .3 * s.z), 0.)) * 2. - 1.) * room;
    }
    vec2 away = p.xy - pointer.xy;
    float near = pointer.z * exp(-dot(away, away) * 5.5);
    p.xy += normalize(away + .0001) * near * .34;
    p.z += near * .7 * s.y;
    float ring = length(p.xy - pulse.xy) - pulse.z * 3.4;
    float hit = pulse.w * exp(-ring * ring * 9.);
    p.xy += normalize(p.xy - pulse.xy + .0001) * hit * .55;
    p.z += hit * (s.y - .3) * 1.4;
    float depth = DEPTH - p.z;
    gl_Position = vec4(p.xy * LENS / vec2(view.x / view.y, 1.), depth - 1., depth);
    float soft = abs(p.z) * (dust ? 7. : 1.5);
    float dot0 = grain * (.75 + s.z * 1.1) * DEPTH / max(depth, .35);
    float width = min(dot0 + soft * grain * .55, view.y * .06);
    gl_PointSize = depth < .35 ? 0. : max(width, 1.);
    blur = clamp(soft * .35, 0., 1.);
    vec3 tone = mix(mix(a0, a1, a.w), mix(b0, b1, b.w), local);
    float glint = .72 + .28 * sin(time * (1. + s.y * 3.) + s.x * 40.);
    float energy = gain * glint * (dust ? 1. : lit) * pow(min(1., dot0 / width), 1.6) * (1. - hidden);
    energy *= 1. + flight * .5 + hit * 2.5 + near;
    tone = mix(tone, vec3(1., .93, .86), clamp(hit * .7 + flight * bang * .3, 0., 1.));
    tint = vec4(tone * energy * (dust ? .6 : 1.), 1.);
}`;

const fragmentSource = `#version 300 es
precision mediump float;
in vec4 tint;
in float blur;
out vec4 color;
void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    float crisp = 1. - smoothstep(.35, 1., r);
    float bokeh = (1. - smoothstep(.86, 1., r)) * (.55 + .45 * smoothstep(.5, .9, r));
    color = vec4(tint.rgb * mix(crisp, bokeh, blur), 1.);
}`;

const skyVertex = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;

const skyFragment = `#version 300 es
precision highp float;
uniform vec2 view, origin, center;
uniform vec3 tone, ink;
uniform float shock, core, time;
out vec4 color;
void main() {
    vec2 uv = ((gl_FragCoord.xy - origin) / view * 2. - 1.) * vec2(view.x / view.y, 1.) * 2.;
    vec2 at = uv - center;
    float r = length(at);
    vec3 c = ink + tone * .13 * exp(-r * r * .5) + tone * .05 * exp(-r * .7);
    float ring = r - shock * 5.;
    c += (vec3(1., .72, .5) * exp(-ring * ring * 26.) + tone * exp(-ring * ring * 2.5) * .35) * shock * (1. - shock) * 3.2;
    float beat = .85 + .15 * sin(time * 9.) * sin(time * 5.3);
    c += core * beat * (vec3(1., .86, .7) * .05 / (r * r + .03) + tone * .5 * exp(-r * 1.9) + vec3(1., .6, .35) * .012 / (abs(at.y) * 2. + .012) * exp(-abs(at.x) * .9));
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
    color = vec4(c, 1.);
}`;

const INK = rgb(0x05070b);
// A moment when every object is complete: lines typed, rings locked, eye open.
const SETTLED = 7.4;

class Engine {
    constructor(canvas, count) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('WebGL 2 unavailable');
        this.gl = gl;
        this.count = this.drawn = count;
        this.shapes = new Map();
        this.points = this.program(vertexSource, fragmentSource);
        this.sky = this.program(skyVertex, skyFragment);
        this.empty = gl.createVertexArray();
        this.layout = gl.createVertexArray();
        const seeds = new Float32Array(count * 4).map(R);
        gl.bindVertexArray(this.layout);
        this.attribute(2, this.buffer(seeds));
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.SCISSOR_TEST);
        gl.blendFunc(gl.ONE, gl.ONE);
    }
    program(vertex, fragment) {
        const { gl } = this;
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
            throw new Error(gl.getProgramInfoLog(program) || gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
        }
        const slots = {};
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
            const { name } = gl.getActiveUniform(program, i);
            slots[name] = gl.getUniformLocation(program, name);
        }
        return { program, set: (name, ...v) => gl[`uniform${v.length}f`](slots[name], ...v) };
    }
    buffer(data) {
        const { gl } = this;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return buffer;
    }
    attribute(slot, buffer) {
        const { gl } = this;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 0, 0);
    }
    shape(name) {
        if (!this.shapes.has(name)) {
            const sample = makers[name]();
            const data = new Float32Array(this.count * 4);
            for (let i = 0; i < this.count; i++) data.set(sample(), i * 4);
            this.shapes.set(name, this.buffer(data));
        }
        return this.shapes.get(name);
    }
    draw({ x = 0, y = 0, width, height, from, to = from, stage = 0, time, scatter = 0, rush = 0, style = 0, travel = 0, gaze = [0, 0], offsetFrom, offsetTo = offsetFrom,
        zone = 1, pointer = [0, 0, 0], lean = [0, 0], pulse = [0, 0, 0, 0], ratio = 1, zoom = 1, light = 1 }) {
        const { gl } = this;
        const A = looks[from], B = looks[to];
        const bufferA = this.shape(from), bufferB = this.shape(to);
        const aspect = width / height;
        const fit = look => (look.wide ? 1 : zoom) * Math.min(look.size, aspect * 2 * (look.wide ? .92 : zone) / (look.reach || 1));
        const between = key => lerp(A[key] || 0, B[key] || 0, stage);
        const center = [0, 1].map(axis => lerp(offsetFrom[axis], offsetTo[axis], stage) * (axis ? 2 : aspect * 2));
        const colors = [A.c[0], A.c[1], B.c[0], B.c[1]].map(rgb);
        const bang = from === 'seed' && to !== 'seed' ? stage : 0;
        gl.viewport(x, y, width, height);
        gl.scissor(x, y, width, height);

        gl.disable(gl.BLEND);
        gl.useProgram(this.sky.program);
        gl.bindVertexArray(this.empty);
        const sky = this.sky.set;
        sky('view', width, height);
        sky('origin', x, y);
        sky('center', ...center);
        sky('ink', ...INK);
        sky('tone', ...[0, 1, 2].map(i => lerp((colors[0][i] + colors[1][i]) / 2, (colors[2][i] + colors[3][i]) / 2, stage)));
        sky('shock', bang);
        sky('core', from === 'seed' ? Math.pow(1 - stage, 5) : 0);
        sky('time', time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.BLEND);
        gl.useProgram(this.points.program);
        gl.bindVertexArray(this.layout);
        this.attribute(0, bufferA);
        this.attribute(1, bufferB);
        const set = this.points.set;
        set('view', width, height);
        set('offset', ...center);
        set('swirl', A.swirl || 0, B.swirl || 0);
        set('kind', A.kind || 0, B.kind || 0);
        set('gaze', ...gaze);
        set('rush', rush);
        set('style', style);
        set('travel', travel);
        ['a0', 'a1', 'b0', 'b1'].forEach((name, i) => set(name, ...colors[i]));
        set('pointer', ...pointer, 0);
        set('pulse', ...pulse);
        set('stage', stage);
        set('time', time);
        const size = lerp(fit(A), fit(B), stage);
        set('size', size);
        set('yaw', between('turn') + Math.sin(time * .42) * between('sway') + lean[0] * .3);
        set('tilt', between('tilt') + Math.sin(time * .31) * .05 - lean[1] * .16);
        set('bang', from === 'seed' ? 1 : 0);
        set('scatter', scatter);
        set('solid', between('solid') * (1 - Math.min(1, scatter)));
        const fine = Math.sqrt(height / ratio / 860) * (compact.matches ? 1.25 : 1);
        set('grain', 1.28 * ratio * fine * lerp(A.grain || 1, B.grain || 1, stage));
        // Hold exposure steady: small or crowded shapes dim, large or sparse ones brighten.
        const room = Math.pow(size * height / ratio / 1260, 2) / (this.drawn / 64000 * fine * fine);
        set('gain', .5 * light * clamp(Math.sqrt(room), .26, 1.7) * lerp(A.gain || 1, B.gain || 1, stage));
        gl.drawArrays(gl.POINTS, 0, this.drawn);
    }
}

/* ---------- Type that assembles with the particles ---------- */

function wordsOf(element) {
    const text = element.textContent.trim();
    element.setAttribute('aria-label', text);
    element.replaceChildren(...text.split(/\s+/).flatMap(word => {
        const span = document.createElement('span');
        span.ariaHidden = 'true';
        span.textContent = word;
        return [span, ' '];
    }));
    return [...element.children];
}
function lettersOf(element) {
    const text = element.textContent.trim();
    element.setAttribute('aria-label', text);
    let order = 0;
    // Break only where the plain title could: after spaces and hyphens.
    element.replaceChildren(...text.split(/(?<=[\s-])/).flatMap(part => {
        const word = document.createElement('span');
        word.className = 'letters';
        word.ariaHidden = 'true';
        for (const letter of part.trim()) {
            const span = document.createElement('span');
            span.textContent = letter;
            span.style.cssText = `--i:${order++};--x:${Math.round(spread(130))}px;--y:${Math.round(spread(110))}px;--r:${Math.round(spread(80))}deg`;
            word.append(span);
        }
        return /\s$/.test(part) ? [word, ' '] : [word];
    }));
}

/* ---------- Home film ---------- */

function film(section) {
    const canvas = section.querySelector('canvas');
    const chapters = [...section.querySelectorAll('[data-shape]')].filter(chapter => chapter.offsetParent !== null);
    const ticks = new Map([...section.querySelectorAll('.signal-index a')].map(link => [link.hash.slice(1), link]));
    const pauseButton = section.querySelector('[data-signal-pause]');
    let engine, frame = 0, last = 0, time = reduced.matches ? SETTLED : 0, inView = false, paused = false, position = -1;
    let quality = 1, centers = [], active;
    const pace = { frames: 0, sum: 0, before: 0, step: 0, undo: null };
    const pointer = [0, 0, 0], goal = [0, 0, 0], lean = [0, 0];
    const pulse = [0, 0, 0, 0];
    const still = () => paused || reduced.matches;
    const bio = section.querySelector('[data-read]');
    const words = bio && !reduced.matches ? wordsOf(bio) : [];
    const story = bio?.closest('.chapter');
    if (!reduced.matches) section.querySelectorAll('.chapter-project h2 a, .chapter-skills h2, .chapter-contact h2').forEach(lettersOf);

    function build() { engine = new Engine(canvas, compact.matches ? 24000 : 64000); }
    function measure() {
        const ratio = Math.min(devicePixelRatio || 1, compact.matches ? 1.6 : 1.3) * quality;
        const { clientWidth: w, clientHeight: h } = canvas;
        const fit = Math.min(1, Math.sqrt(3600000 / (w * h * ratio * ratio || 1)));
        canvas.width = Math.round(w * ratio * fit);
        canvas.height = Math.round(h * ratio * fit);
        const top = section.getBoundingClientRect().top;
        centers = chapters.map(chapter => {
            const rect = chapter.getBoundingClientRect();
            return rect.top - top + rect.height / 2;
        });
        wake();
    }
    // Which chapter sits at the middle of the screen, as a fractional index.
    function progress() {
        const middle = innerHeight / 2 - section.getBoundingClientRect().top;
        if (middle <= centers[0]) return 0;
        for (let i = 1; i < centers.length; i++) {
            if (middle < centers[i]) return i - 1 + (middle - centers[i - 1]) / (centers[i] - centers[i - 1]);
        }
        return centers.length - 1;
    }
    const place = chapter => compact.matches
        ? [0, chapter.dataset.at === 'center' ? .12 : .34]
        : [chapter.dataset.at === 'center' ? 0 : chapter.dataset.at === 'left' ? -.46 : .46, chapter.dataset.lift ? Number(chapter.dataset.lift) : 0];

    // The eye looks at the pointer, or glances around on its own.
    const look = [0, 0];
    function gazeAt(at) {
        const wide = canvas.clientWidth / canvas.clientHeight * 2;
        const glance = Math.floor(time / 1.9);
        const aim = pointer[2] > .3
            ? [clamp((pointer[0] - at[0] * wide) / 1.6, -1, 1), clamp((pointer[1] - at[1] * 2) / 1.3, -1, 1)]
            : [(hash(glance) - .5) * 1.5, (hash(glance, 5) - .5) * .9];
        for (let i = 0; i < 2; i++) look[i] = still() ? 0 : lerp(look[i], aim[i], .16);
        return look;
    }

    function mark(index) {
        if (active === chapters[index]) return;
        active?.classList.remove('is-live');
        ticks.get(active?.id)?.removeAttribute('aria-current');
        active = chapters[index];
        active.classList.add('is-live');
        ticks.get(active.id)?.setAttribute('aria-current', 'true');
        section.toggleAttribute('data-indexed', ticks.has(active.id));
        section.style.setProperty('--tone', '#' + looks[active.dataset.shape].c[1].toString(16).padStart(6, '0'));
    }
    // Trade resolution, then particles, for frame rate. Undo a cut that did not
    // help: the display or browser is the limit there, not the GPU.
    function govern(delta) {
        if (pace.step > 2) return;
        pace.sum += delta;
        if (++pace.frames < 60) return;
        const average = pace.sum / pace.frames;
        pace.frames = pace.sum = 0;
        if (pace.undo && average > pace.before * .9) { pace.undo(); pace.step = 3; return; }
        pace.undo = null;
        if (average < .024) return;
        pace.before = average;
        if (pace.step++ === 0) {
            quality = .67;
            pace.undo = () => { quality = 1; measure(); };
            measure();
        } else {
            const drawn = engine.drawn;
            engine.drawn = Math.round(drawn * .55);
            pace.undo = () => { engine.drawn = drawn; };
        }
    }
    function render(now) {
        frame = 0;
        if (!inView || document.hidden || !engine || engine.gl.isContextLost()) return;
        const delta = last ? (now - last) / 1000 : .016;
        last = now;
        if (!still()) time += Math.min(delta, .05);
        const wanted = progress();
        if (position < 0 || reduced.matches || Math.abs(wanted - position) > 2.5) position = wanted;
        else position += (wanted - position) * (1 - Math.exp(-9 * Math.min(delta, .05)));
        mark(Math.round(wanted));
        if (words.length) {
            const box = story.getBoundingClientRect();
            const read = clamp(((innerHeight / 2 - box.top) / box.height - .2) / .27) * words.length;
            words.forEach((word, i) => word.style.setProperty('--read', clamp(read - i + .2).toFixed(2)));
        }
        const index = Math.min(Math.floor(position), chapters.length - 2);
        const part = position - index;
        const stage = reduced.matches ? Math.round(part) : smooth(.2, .8, part);
        for (let i = 0; i < 3; i++) pointer[i] += (goal[i] - pointer[i]) * .12;
        lean[0] = pointer[0] / 3.2 * pointer[2];
        lean[1] = pointer[1] / 2 * pointer[2];
        if (pulse[3] > 0) { pulse[2] += delta; pulse[3] = Math.max(0, 1 - pulse[2] / 1.3); }
        const push = still() ? [0, 0, 0] : pointer;
        engine.draw({
            width: canvas.width, height: canvas.height, ratio: canvas.height / canvas.clientHeight,
            from: chapters[index].dataset.shape, to: chapters[index + 1].dataset.shape, stage, time,
            rush: still() ? 0 : clamp((wanted - position) * 1.6, -1, 1), style: index ? index % 3 : 0, travel: position,
            gaze: gazeAt(place(chapters[position - index < .5 ? index : index + 1])),
            offsetFrom: place(chapters[index]), offsetTo: place(chapters[index + 1]),
            zone: compact.matches ? .8 : .47, zoom: compact.matches ? .72 : 1, pointer: push, lean: still() ? [0, 0] : lean, pulse,
        });
        if (delta < .4) govern(delta);
        if (!still() || pulse[3] > 0 || Math.abs(wanted - position) > .001) wake();
    }
    function wake() { if (!frame) frame = requestAnimationFrame(render); }

    build();
    section.dataset.live = '';
    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        last = 0;
        if (inView) wake();
    }, { rootMargin: '30% 0px' });
    observer.observe(section);
    new ResizeObserver(measure).observe(section);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', wake, { passive: true });
    document.addEventListener('visibilitychange', () => { last = 0; wake(); });
    reduced.addEventListener('change', () => location.reload());
    document.fonts?.load('800 100px Manrope').then(() => { engine.shapes.delete('name'); wake(); }).catch(() => {});

    const world = event => {
        const rect = canvas.getBoundingClientRect();
        return [((event.clientX - rect.left) / rect.width * 2 - 1) * rect.width / rect.height * 2, (1 - (event.clientY - rect.top) / rect.height * 2) * 2];
    };
    section.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        [goal[0], goal[1]] = world(event);
        goal[2] = 1;
    }, { passive: true });
    section.addEventListener('pointerleave', () => { goal[2] = 0; });
    section.addEventListener('click', event => {
        if (still() || event.target.closest('a, button')) return;
        pulse.splice(0, 4, ...world(event), 0, 1);
        wake();
    });
    pauseButton.hidden = reduced.matches;
    pauseButton.addEventListener('click', () => {
        paused = !paused;
        pauseButton.setAttribute('aria-pressed', String(paused));
        pauseButton.textContent = paused ? 'Play motion' : 'Pause motion';
        wake();
    });
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { build(); wake(); });

    // Build upcoming shapes between frames so no chapter hitches on arrival.
    const queue = [...new Set(chapters.map(chapter => chapter.dataset.shape))];
    const idle = window.requestIdleCallback || (task => setTimeout(task, 60));
    (function prepare() {
        const next = queue.shift();
        if (!next) return;
        idle(() => { if (!engine.gl.isContextLost()) engine.shape(next); prepare(); }, { timeout: 1500 });
    })();
}

/* ---------- Cards and page headers: many small views drawn by one shared context ---------- */

function views(canvases) {
    const shared = document.createElement('canvas');
    const count = compact.matches || canvases.every(canvas => !canvas.closest('.signal-hero')) ? 17000 : 44000;
    let engine = new Engine(shared, count);
    shared.addEventListener('webglcontextlost', event => event.preventDefault());
    shared.addEventListener('webglcontextrestored', () => { engine = new Engine(shared, count); wake(); });
    let frame = 0, last = 0, time = reduced.matches ? SETTLED : 0;
    const items = canvases.map(canvas => {
        const item = { canvas, context: canvas.getContext('2d', { alpha: false }), visible: false, scatter: reduced.matches ? 0 : 1, pointer: [0, 0, 0], goal: [0, 0, 0], drawn: false };
        const area = canvas.closest('a, section, article') || canvas;
        area.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            const rect = canvas.getBoundingClientRect();
            item.goal = [((event.clientX - rect.left) / rect.width * 2 - 1) * rect.width / rect.height * 2, (1 - (event.clientY - rect.top) / rect.height * 2) * 2, 1];
        }, { passive: true });
        area.addEventListener('pointerleave', () => { item.goal[2] = 0; });
        return item;
    });
    function size() {
        for (const item of items) {
            const ratio = Math.min(devicePixelRatio || 1, 1.5);
            item.canvas.width = Math.round(item.canvas.clientWidth * ratio) || 1;
            item.canvas.height = Math.round(item.canvas.clientHeight * ratio) || 1;
            item.drawn = false;
        }
        shared.width = Math.max(...items.map(item => item.canvas.width));
        shared.height = Math.max(...items.map(item => item.canvas.height));
        wake();
    }
    function render(now) {
        frame = 0;
        if (document.hidden || engine.gl.isContextLost()) return;
        const delta = Math.min(last ? (now - last) / 1000 : .016, .05);
        last = now;
        if (!reduced.matches) time += delta;
        let busy = false;
        for (const item of items) {
            if (!item.visible || (reduced.matches && item.drawn)) continue;
            busy = true;
            item.drawn = true;
            item.scatter *= Math.exp(-3.4 * delta);
            for (let i = 0; i < 3; i++) item.pointer[i] += (item.goal[i] - item.pointer[i]) * .14;
            const { width, height } = item.canvas;
            const center = [Number(item.canvas.dataset.x || 0), Number(item.canvas.dataset.y || 0)];
            engine.draw({
                x: 0, y: shared.height - height, width, height, from: item.canvas.dataset.shape, time, scatter: item.scatter,
                offsetFrom: compact.matches ? [0, center[1]] : center, zone: .84, light: 1.45, pointer: item.pointer, zoom: Number(item.canvas.dataset.zoom || .92),
                gaze: [clamp(item.pointer[0] - center[0] * width / height * 2, -1, 1) * item.pointer[2], clamp(item.pointer[1], -1, 1) * item.pointer[2]],
                lean: [item.pointer[0] * .5 * item.pointer[2], item.pointer[1] * .5 * item.pointer[2]], ratio: height / item.canvas.clientHeight,
            });
            item.context.drawImage(shared, 0, 0, width, height, 0, 0, width, height);
        }
        if (busy && !reduced.matches) wake();
    }
    function wake() { if (!frame) frame = requestAnimationFrame(render); }
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) items.find(item => item.canvas === entry.target).visible = entry.isIntersecting;
        wake();
    });
    items.forEach(item => observer.observe(item.canvas));
    new ResizeObserver(size).observe(document.documentElement);
    document.addEventListener('visibilitychange', () => { last = 0; wake(); });
}

try {
    const section = document.querySelector('[data-signal]');
    if (section) film(section);
    const canvases = [...document.querySelectorAll('canvas[data-shape]')];
    if (canvases.length) views(canvases);
} catch (error) {
    // Without WebGL the same content collapses into a plain, readable page.
    document.documentElement.dataset.plain = '';
    console.warn('Particle field unavailable', error);
}
})();
