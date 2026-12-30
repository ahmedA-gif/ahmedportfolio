import * as THREE from '../vendor/three/three.module.min.js';

const material = (color, metalness = .38, roughness = .56) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
const lightMaterial = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const cube = new THREE.BoxGeometry(1, 1, 1);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 48);

const palette = {
    steel: material(0x30415c),
    dark: material(0x111b30),
    panel: material(0x26344b),
    edge: material(0x607d9b, .5),
    deck: material(0x172436, .3),
    black: material(0x090d18, .05),
    cyan: lightMaterial(0x75fff4),
    blue: lightMaterial(0x5e9dff),
    violet: lightMaterial(0xbe92ff),
    amber: lightMaterial(0xffaa5b),
    white: lightMaterial(0xcfeeff),
};

function box(parent, shade, size, position) {
    const object = new THREE.Mesh(cube, shade);
    object.scale.set(...size);
    object.position.set(...position);
    parent.add(object);
    return object;
}

function drum(parent, shade, radius, height, y, x = 0, z = 0) {
    const object = new THREE.Mesh(cylinder, shade);
    object.position.set(x, y, z);
    object.scale.set(radius, height, radius);
    parent.add(object);
    return object;
}

function torus(parent, radius, width, shade, position = [0, 0, 0], arc = Math.PI * 2) {
    const object = new THREE.Mesh(new THREE.TorusGeometry(radius, width, 6, 74, arc), shade);
    object.position.set(...position);
    parent.add(object);
    return object;
}

function group(parent, x = 0, y = 0, z = 0) {
    const object = new THREE.Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
}

function texture(draw, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const image = new THREE.CanvasTexture(canvas);
    image.colorSpace = THREE.SRGBColorSpace;
    image.anisotropy = 2;
    return image;
}

let glowMap;
function glow(parent, color, size, opacity, position, height = size) {
    glowMap ??= texture((context, width, height) => {
        const soft = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width / 2);
        soft.addColorStop(0, '#fff');
        soft.addColorStop(.20, '#fffc');
        soft.addColorStop(.45, '#fff4');
        soft.addColorStop(1, '#fff0');
        context.fillStyle = soft;
        context.fillRect(0, 0, width, height);
    }, 128, 128);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowMap, color, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    sprite.scale.set(size, height, 1);
    sprite.position.set(...position);
    parent.add(sprite);
    return sprite;
}

function seededRandom() {
    let current = 2837;
    return () => {
        current = (current * 16807) % 2147483647;
        return (current - 1) / 2147483646;
    };
}

function surface(parent, map, width, height, position) {
    const object = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map, toneMapped: false }),
    );
    object.position.set(...position);
    parent.add(object);
    return object;
}

function exterior() {
    return texture((context, width, height) => {
        const random = seededRandom();
        const sky = context.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#070b27');
        sky.addColorStop(.47, '#121b48');
        sky.addColorStop(1, '#32426c');
        context.fillStyle = sky;
        context.fillRect(0, 0, width, height);

        const bloom = context.createRadialGradient(width * .58, height * .57, 0, width * .58, height * .57, width * .52);
        bloom.addColorStop(0, '#a76bc16a');
        bloom.addColorStop(.45, '#4256a430');
        bloom.addColorStop(1, '#5f6bee00');
        context.fillStyle = bloom;
        context.fillRect(0, 0, width, height);

        for (let index = 0; index < 580; index++) {
            const x = random() * width;
            const y = random() * height;
            const size = random() > .98 ? 2 : .7;
            context.fillStyle = `rgba(188,213,255,${.18 + random() * .6})`;
            context.fillRect(x, y, size, size);
        }

        const planetY = height * 1.23;
        const radius = height * .69;
        context.shadowColor = '#68b9ff';
        context.shadowBlur = 25;
        context.beginPath();
        context.arc(width * .63, planetY, radius, 0, Math.PI * 2);
        const planet = context.createLinearGradient(0, planetY - radius, 0, height);
        planet.addColorStop(0, '#4c7fae');
        planet.addColorStop(.16, '#263d65');
        planet.addColorStop(1, '#0a142c');
        context.fillStyle = planet;
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = '#97e4fa';
        context.lineWidth = 2;
        context.stroke();

        // Deterministic cloud wisps stay inside the planet's silhouette.
        context.save();
        context.clip();
        for (let index = 0; index < 130; index++) {
            const x = width * .34 + random() * width * .58;
            const y = height * .57 + random() * height * .47;
            context.fillStyle = `rgba(132,170,227,${random() * .14})`;
            context.fillRect(x, y, random() * 130, 1 + random() * 2);
        }
        context.restore();
    }, 1280, 480);
}

function instrumentTexture(title, subtitle, tint, variant) {
    return texture((context, width, height) => {
        const backdrop = context.createLinearGradient(0, 0, width, height);
        backdrop.addColorStop(0, '#0a1929');
        backdrop.addColorStop(1, '#050b17');
        context.fillStyle = backdrop;
        context.fillRect(0, 0, width, height);
        context.strokeStyle = '#304b65';
        context.lineWidth = 2;
        context.strokeRect(13, 13, width - 26, height - 26);
        context.fillStyle = tint;
        context.font = 'bold 23px monospace';
        context.fillText(title, 24, 47);
        context.font = '13px monospace';
        context.fillStyle = '#97bbd0';
        context.fillText(subtitle, 24, 67);

        for (let x = 24; x < width - 16; x += 20) {
            context.fillStyle = '#537b984d';
            for (let y = 83; y < height - 19; y += 15) context.fillRect(x, y, 1, 1);
        }
        context.strokeStyle = tint;
        context.lineWidth = 2;
        if (variant === 'orbital') {
            for (let index = 0; index < 4; index++) {
                context.beginPath();
                context.ellipse(width * .55, height * .66, 90, 24, index * .54 + .2, 0, Math.PI * 2);
                context.globalAlpha = .8 - index * .13;
                context.stroke();
            }
        } else if (variant === 'bars') {
            for (let index = 0; index < 18; index++) {
                const size = 15 + Math.abs(Math.sin(index * .76) * Math.cos(index * .2)) * 64;
                context.globalAlpha = .4 + (index % 4) / 7;
                context.fillStyle = tint;
                context.fillRect(26 + index * 24, height - 30 - size, 15, size);
            }
        } else {
            context.beginPath();
            for (let index = 0; index < 80; index++) {
                const y = height * .65 + Math.sin(index * .24) * 20 + Math.sin(index * 1.71) * 6 + Math.cos(index * .61) * 8;
                context.lineTo(24 + index * (width - 48) / 79, y);
            }
            context.stroke();
        }
        context.globalAlpha = 1;
    }, 480, 236);
}

function coordinateMark(parent, name, tint, width, position) {
    const label = surface(parent, texture((context, w, h) => {
        context.fillStyle = '#102033';
        context.fillRect(0, 0, w, h);
        context.fillStyle = tint;
        context.fillRect(0, 0, 9, h);
        context.font = 'bold 38px monospace';
        context.fillText(name, 27, 51);
    }, 500, 73), width, width * .146, position);
    return label;
}

function instrument(parent, x, y, z, width, title, subtitle, tint, variant, rotation = 0) {
    const screen = group(parent, x, y, z);
    screen.rotation.y = rotation;
    box(screen, palette.black, [width + .16, width * .50 + .17, .16], [0, 0, 0]);
    box(screen, palette.edge, [width + .19, .056, .13], [0, -width * .25 - .074, .02]);
    surface(screen, instrumentTexture(title, subtitle, tint, variant), width, width * .492, [0, 0, .087]);
    return screen;
}

function ceilingAndDeck(scene) {
    box(scene, palette.deck, [19, .35, 21], [0, -.27, -2.75]);
    box(scene, palette.dark, [19, .37, 18], [0, 6.0, -3.95]);
    box(scene, palette.panel, [.25, 6, 17.5], [-8.7, 2.9, -3.95]);
    box(scene, palette.panel, [.25, 6, 17.5], [8.7, 2.9, -3.95]);
    box(scene, palette.dark, [17.5, 1.2, .45], [0, .58, -8.83]);
    box(scene, palette.steel, [17.5, .8, .44], [0, 5.6, -8.83]);
    surface(scene, exterior(), 18.8, 5.05, [0, 3.15, -9.15]);
    box(scene, palette.edge, [17.3, .08, .22], [0, 1.23, -8.55]);

    for (const x of [-8.4, -5.65, -2.9, 2.9, 5.65, 8.4]) {
        box(scene, palette.steel, [.21, 4.42, .26], [x, 3.24, -8.66]);
        box(scene, palette.dark, [.13, 4.42, .2], [x + .15, 3.24, -8.64]);
    }

    // A second bay frames the approach from the observation deck.
    for (const side of [-1, 1]) {
        box(scene, palette.panel, [.25, 6, 10], [side * 8.7, 2.9, 9.75]);
        box(scene, palette.blue, [.05, .06, 9], [side * 4.6, .03, 11]);
        for (const z of [6.8, 9.8, 12.8]) {
            box(scene, palette.steel, [.45, 6, .46], [side * 7.7, 3, z]);
            box(scene, palette.cyan, [.045, 4.3, .035], [side * 7.49, 2.9, z + .25]);
            box(scene, palette.edge, [7.8, .22, .42], [side * 3.9, 5.6, z]);
            box(scene, palette.blue, [4.8, .055, .05], [side * 4.4, 5.47, z]);
        }
    }
    box(scene, palette.deck, [19, .35, 9], [0, -.27, 12.25]);
    box(scene, palette.dark, [19, .37, 12], [0, 6, 11]);
    const floorMarkings = [];
    for (let x = -8; x <= 8; x++) floorMarkings.push([x, .001, -9, x, .001, 16]);
    for (let z = -9; z <= 16; z++) floorMarkings.push([-8.4, .001, z, 8.4, .001, z]);
    const floorGeometry = new THREE.BufferGeometry();
    floorGeometry.setAttribute('position', new THREE.Float32BufferAttribute(floorMarkings.flat(), 3));
    scene.add(new THREE.LineSegments(floorGeometry, new THREE.LineBasicMaterial({ color: 0x416280, transparent: true, opacity: .32 })));

    for (const x of [-7.72, -4.6, 4.6, 7.72]) {
        box(scene, palette.dark, [.26, .038, 15.8], [x, .006, -1.35]);
        box(scene, x > 0 ? palette.blue : palette.cyan, [.035, .05, 15.7], [x, .013, -1.35]);
        box(scene, palette.steel, [.52, .36, 16], [x, 5.63, -1.8]);
        box(scene, x > 0 ? palette.violet : palette.white, [.046, .034, 14.7], [x, 5.43, -2.4]);
    }

    for (const z of [-7.9, -4.85, -1.8, 1.25, 4.3]) {
        box(scene, palette.panel, [17.2, .24, .35], [0, 5.59, z]);
        for (const sign of [-1, 1]) {
            const brace = box(scene, palette.edge, [1.65, .19, .25], [sign * 8.13, 5.09, z]);
            brace.rotation.z = sign * Math.PI / 4;
            box(scene, palette.dark, [.26, 4.7, .42], [sign * 8.48, 2.45, z]);
            box(scene, palette.blue, [.025, 2.05, .055], [sign * 8.33, 3.63, z + .21]);
        }
    }

    for (const x of [-7.1, 7.1]) {
        box(scene, palette.steel, [1.7, .13, 4.8], [x, .015, -3.8]);
        for (let index = 0; index < 8; index++) {
            box(scene, palette.black, [1.46, .045, .13], [x, .09, -5.7 + index * .54]);
        }
    }
    glow(scene, 0x6a78ff, 11, .25, [1, 3.45, -8.52], 7);
    glow(scene, 0x56c6ff, 8, .26, [-3.5, .24, -4], 1.35);
    glow(scene, 0xc06aff, 7, .28, [3.8, .24, -3.1], 1.15);
}

function serverBank(parent, x, z, tint) {
    const rack = group(parent, x, 0, z);
    box(rack, palette.dark, [1.04, 3.54, .85], [0, 1.75, 0]);
    box(rack, palette.edge, [1.09, .09, .95], [0, 3.51, 0]);
    for (const sign of [-1, 1]) box(rack, palette.steel, [.05, 3.41, .094], [sign * .48, 1.76, .441]);
    for (let slot = 0; slot < 9; slot++) {
        const y = .38 + slot * .34;
        box(rack, palette.panel, [.89, .24, .07], [0, y, .445]);
        box(rack, palette.black, [.69, .056, .075], [-.08, y + .015, .48]);
        box(rack, slot % 3 ? tint : palette.amber, [.032, .038, .02], [.34, y + .017, .522]);
    }
    return rack;
}

function seat(parent, x, z, rotation) {
    const chair = group(parent, x, 0, z);
    chair.rotation.y = rotation;
    drum(chair, palette.dark, .39, .13, .13);
    drum(chair, palette.edge, .11, .47, .39);
    box(chair, palette.panel, [.69, .15, .68], [0, .69, 0]);
    box(chair, palette.edge, [.67, .69, .09], [0, 1.03, .32]);
    box(chair, palette.dark, [.58, .59, .10], [0, 1.04, .363]);
    box(chair, palette.blue, [.33, .035, .012], [0, 1.21, .421]);
}

function desk(scene, x, z, rotation, config) {
    const stand = group(scene, x, 0, z);
    stand.userData.station = x < 0 ? 'vault' : 'operator';
    stand.rotation.y = rotation;
    box(stand, palette.steel, [3.26, .15, 1.38], [0, 1.04, 0]);
    box(stand, palette.dark, [3.44, .08, 1.44], [0, 1.1, .01]);
    box(stand, config.highlight, [3.19, .019, .028], [0, 1.065, .732]);
    for (const side of [-1, 1]) {
        box(stand, palette.dark, [.66, .95, .86], [side * 1.2, .51, -.05]);
        box(stand, palette.panel, [.50, .74, .045], [side * 1.2, .56, .406]);
        box(stand, config.highlight, [.28, .022, .026], [side * 1.2, .675, .435]);
    }
    instrument(stand, -.6, 1.69, -.33, 1.62, config.title, config.subtitle, config.tint, 'wave', .06);
    instrument(stand, .95, 1.62, -.35, 1.22, config.sideTitle, config.sideSubtitle, config.tint, config.variant, -.18);
    box(stand, palette.black, [1.02, .034, .34], [-.42, 1.162, .43]);
    for (let index = 0; index < 9; index++) {
        box(stand, config.highlight, [.057, .011, .037], [-.82 + index * .097, 1.184, .421 + (index % 2) * .06]);
    }
    box(stand, palette.panel, [.21, .035, .3], [.47, 1.162, .42]);
    coordinateMark(stand, config.sign, config.tint, 2.22, [0, .87, .766]);
    glow(stand, config.glow, 2.9, .26, [0, 1.58, -.31], 1.41);
    seat(stand, -.34, 1.45, -.18);
}

function makeParticleCore(parent) {
    const random = seededRandom();
    const data = [];
    for (let index = 0; index < 400; index++) {
        const phi = Math.acos(2 * random() - 1);
        const theta = random() * Math.PI * 2;
        const radius = .59 + random() * .27;
        data.push(radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta));
    }
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
    const cloud = new THREE.Points(points, new THREE.PointsMaterial({
        color: 0xaffeef, size: .025, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    parent.add(cloud);
    return cloud;
}

function reactor(scene) {
    const platform = group(scene, .75, 0, -2.65);
    drum(platform, palette.dark, 1.92, .23, .15);
    drum(platform, palette.edge, 1.62, .065, .294);
    drum(platform, palette.panel, 1.53, .19, .40);
    drum(platform, palette.black, 1.23, .085, .59);
    drum(platform, palette.steel, .94, .16, .69);
    torus(platform, 1.75, .029, palette.cyan, [0, .269, 0]).rotation.x = Math.PI / 2;
    torus(platform, 1.29, .023, palette.violet, [0, .53, 0]).rotation.x = Math.PI / 2;
    torus(platform, .88, .021, palette.cyan, [0, .78, 0]).rotation.x = Math.PI / 2;
    coordinateMark(platform, 'NEURAL CORE', '#78ffe9', 1.73, [0, .45, 1.56]);

    for (let index = 0; index < 8; index++) {
        const panel = group(platform);
        panel.rotation.y = index * Math.PI / 4;
        box(panel, palette.edge, [.23, .095, .36], [0, .325, 1.63]);
        box(panel, palette.cyan, [.17, .025, .052], [0, .378, 1.68]);
    }

    const housing = group(platform, 0, 2.17, 0);
    const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(.53, 1), new THREE.MeshStandardMaterial({
        color: 0x5f4db2, emissive: 0x492da5, emissiveIntensity: .75, metalness: .43, roughness: .24, flatShading: true,
    }));
    housing.add(crystal);
    housing.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.575, 1), new THREE.MeshBasicMaterial({
        color: 0xa8c3ff, transparent: true, opacity: .36, wireframe: true,
    })));
    const cloud = makeParticleCore(housing);
    const rings = [palette.cyan, palette.violet, palette.blue].map((tint, index) => {
        const ring = group(housing);
        const radius = .92 + .23 * index;
        torus(ring, radius, .018, tint);
        const track = torus(ring, radius + .052, .010, tint, [0, 0, 0], Math.PI * .74);
        track.rotation.z = index * 1.45;
        box(ring, tint, [.12, .061, .062], [radius, 0, 0]);
        return ring;
    });
    const pulse = glow(platform, 0x7866ff, 4.2, .57, [0, 2.18, .06]);
    glow(platform, 0x29d4ec, 3.7, .37, [0, .86, .02], 2.35);
    glow(platform, 0xa182ff, 3.1, .36, [0, 2.18, .055]);
    const emitter = new THREE.Mesh(
        new THREE.CylinderGeometry(.34, .66, 1.42, 32, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x39dfff, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    emitter.position.y = 1.48;
    platform.add(emitter);
    return { platform, housing, crystal, cloud, rings, pulse };
}

function uplink(scene) {
    const station = group(scene, 5.6, 0, -7.34);
    station.userData.station = 'uplink';
    station.rotation.y = -.1;
    box(station, palette.dark, [2.5, 4.38, .37], [0, 2.17, 0]);
    box(station, palette.panel, [2.13, 3.49, .34], [0, 1.88, .22]);
    box(station, palette.black, [1.73, 3.17, .05], [0, 1.85, .42]);
    for (const side of [-1, 1]) {
        box(station, palette.edge, [.17, 3.87, .43], [side * 1.14, 1.94, .25]);
        box(station, palette.amber, [.054, 3.54, .08], [side * 1.04, 1.95, .48]);
    }
    box(station, palette.amber, [2.1, .036, .086], [0, 3.72, .48]);
    box(station, palette.amber, [.054, 2.67, .034], [0, 1.69, .459]);
    coordinateMark(station, 'CONTACT UPLINK', '#ffd099', 2.25, [0, 4.07, .27]);
    glow(station, 0xeda255, 2.6, .37, [0, 2.05, .45], 3.7);
    const panel = instrument(station, -1.55, 1.25, .37, .55, 'UPLINK', 'CONTACT', '#ffd694', 'bars', .1);
    panel.rotation.x = -.2;
}

function dataStreams(scene) {
    const makeRoute = (waypoints, color) => {
        const route = new THREE.CatmullRomCurve3(
            waypoints.map(point => new THREE.Vector3(...point)), false, 'centripetal',
        );
        const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(route.getPoints(45)),
            new THREE.LineBasicMaterial({ color, transparent: true, opacity: .38, blending: THREE.AdditiveBlending }),
        );
        scene.add(line);
        return { route, color };
    };
    const routes = [
        makeRoute([[.75, .55, -2.65], [-.9, .16, -1.4], [-2.66, .10, -.62], [-3.79, .80, -2.03]], 0x5df8ed),
        makeRoute([[.75, .59, -2.65], [2.55, .14, -1.32], [4.23, .12, -.61], [5.46, .82, -2.11]], 0x9a9cff),
        makeRoute([[.75, .61, -2.65], [1.89, .11, -4.52], [3.88, .12, -5.53], [5.50, 1.08, -6.86]], 0xffb277),
    ];
    const sparks = new THREE.InstancedMesh(
        new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), routes.length * 4,
    );
    sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    sparks.frustumCulled = false;
    scene.add(sparks);
    const matrix = new THREE.Matrix4();
    const point = new THREE.Vector3();
    const color = new THREE.Color();
    for (const [index, { color: tint }] of routes.entries()) {
        for (let spark = 0; spark < 4; spark++) sparks.setColorAt(index * 4 + spark, color.setHex(tint));
    }

    return time => {
        for (const [index, { route }] of routes.entries()) {
            for (let spark = 0; spark < 4; spark++) {
                const phase = (time * (.25 + index * .06) + spark * .25 + index * .11) % 1;
                route.getPointAt(phase, point);
                matrix.makeTranslation(point.x, point.y, point.z);
                sparks.setMatrixAt(index * 4 + spark, matrix);
            }
        }
        sparks.instanceMatrix.needsUpdate = true;
    };
}

// Bake fine surface detail and light spill once, without a reflection pass per frame.
function finishDeck(scene) {
    const random = seededRandom();
    const tiles = texture((ctx, w, h) => {
        ctx.fillStyle = '#43566b';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4000; i++) {
            ctx.fillStyle = random() > .5 ? '#ffffff10' : '#00000018';
            ctx.fillRect(random()*w, random()*h, random()*20, 1);
        }
        ctx.strokeStyle = '#142337';
        ctx.lineWidth = 4;
        ctx.strokeRect(1, 1, w-2, h-2);
        ctx.strokeStyle = '#708298';
        ctx.lineWidth = 1;
        ctx.strokeRect(4, 4, w-8, h-8);
        for (const x of [13,w-13]) {
            for (const y of [13,h-13]) {
                ctx.fillStyle = '#1a2739';
                ctx.beginPath();
                ctx.arc(x,y,3,0,Math.PI*2);
                ctx.fill();
            }
        }
    }, 256, 256);
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
    tiles.repeat.set(14, 23);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28,46),
        new THREE.MeshStandardMaterial({map:tiles, metalness:.42, roughness:.4}));
    floor.rotation.x = -Math.PI/2;
    floor.position.set(0,-.04,13);
    floor.receiveShadow = true;
    scene.add(floor);

    function pool(x,z,width,length,color,opacity,shadow=false) {
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(width,length),
            new THREE.MeshBasicMaterial({
                map:glowMap, transparent:true, depthWrite:false, opacity, color,
                blending:shadow ? THREE.NormalBlending : THREE.AdditiveBlending,
            }));
        patch.position.set(x,-.03,z);
        patch.rotation.x = -Math.PI/2;
        patch.renderOrder = shadow ? 2 : 1;
        scene.add(patch);
    }
    for (const [x,z,radius] of [[.75,-2.65,5],[-3.93,-2.42,5],[5.35,-2.42,5],[-4.6,-6.8,6],[2.75,-7.6,2]]) {
        pool(x,z,radius,radius*.75,0x000000,.96,true);
    }
    pool(.75,-1.2,4,8,0x688fff,.53);
    pool(5.6,-5.6,2.8,7,0xff9449,.56);
    for (const side of [-1,1]) {
        pool(side*4.6,1,1.65,18,0x55bfff,.25);
        for (const z of [18,23,28,33]) {
            pool(side*6,z,9,6,0x79bfff,.21);
            pool(side*12.5,z,3,3,0x000000,.9,true);
            glow(scene,0x9effff,7,.32,[side*6,6.6,z],.66);
        }
    }
}

export function buildLab(compact) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x091224);
    scene.fog = new THREE.FogExp2(0x101d36, .022);
    scene.add(new THREE.HemisphereLight(0xb7d7ff, 0x495275, 1.16));
    const overhead = new THREE.DirectionalLight(0xffe1bc, 3.3);
    overhead.position.set(-6, 9, -8);
    overhead.castShadow = true;
    const resolution = compact ? 1024 : 2048;
    overhead.shadow.mapSize.set(resolution, resolution);
    Object.assign(overhead.shadow.camera, {left:-12, right:12, top:12, bottom:-12, near:.1, far:32});
    overhead.shadow.camera.updateProjectionMatrix();
    overhead.shadow.normalBias = .026;
    overhead.shadow.bias = -.0003;
    overhead.shadow.radius = 3;
    const rim = new THREE.PointLight(0xffaa64, 34, 9, 2);
    rim.position.set(5.5, 3.2, -5.9);
    scene.add(rim);
    const projector = new THREE.PointLight(0x789bff, 23, 7, 2);
    projector.position.set(.75, 2, -2.65);
    scene.add(projector);
    scene.add(overhead);
    const side = new THREE.PointLight(0x775bff, 30, 13, 1.8);
    side.position.set(3.5, 3.3, -4.6);
    scene.add(side);
    const fill = new THREE.PointLight(0x35d9ff, 39, 11, 1.7);
    fill.position.set(-4.8, 2.5, -1.9);
    scene.add(fill);

    ceilingAndDeck(scene);
    const modeling = group(scene, -1.95, 0, -7.65);
    modeling.userData.station = 'modeling';
    box(modeling, palette.steel, [.3, 3, .38], [0, 1.5, 0]);
    box(modeling, palette.dark, [2.9, .3, 1.1], [0, .15, 0]);
    instrument(modeling, 0, 3.5, 0, 3.15, 'AGENT-BASED MODELING', 'DISPATCH / QA / RESCUE / RESEARCH', '#99fff3', 'orbital');
    box(modeling, palette.cyan, [3, .035, .05], [0, 2.56, .08]);
    serverBank(scene, -6.91, -6.58, palette.cyan);
    serverBank(scene, -5.73, -6.73, palette.blue);
    serverBank(scene, -4.55, -6.9, palette.cyan);
    serverBank(scene, 2.75, -7.63, palette.violet);
    desk(scene, -3.93, -2.42, .25, {
        title: 'PROJECT VAULT', subtitle: 'MODELS  /  BUILDS  /  EXPERIMENTS', tint: '#79fff0',
        sideTitle: 'CASE STUDIES', sideSubtitle: 'PORTFOLIO INDEX', variant: 'bars',
        sign: 'PROJECT VAULT', highlight: palette.cyan, glow: 0x4ef3ff,
    });
    desk(scene, 5.35, -2.42, -.38, {
        title: 'OPERATOR DESK', subtitle: 'MUHAMMAD AHMED NAEEM', tint: '#9fc8ff',
        sideTitle: 'SKILLS', sideSubtitle: 'PYTHON  /  ML  /  AI', variant: 'orbital',
        sign: 'OPERATOR DESK', highlight: palette.blue, glow: 0x6aa5ff,
    });
    uplink(scene);
    // Batch fixed architecture while retaining individual interactive meshes for picking.
    scene.updateMatrixWorld(true);
    const batches = new Map();
    scene.traverse(object => {
        if (object.geometry !== cube) return;
        for (let ancestor = object; ancestor; ancestor = ancestor.parent) {
            if (ancestor.userData.station) return;
        }
        if (!batches.has(object.material)) batches.set(object.material, []);
        batches.get(object.material).push(object);
    });
    for (const [shade, meshes] of batches) {
        const batch = new THREE.InstancedMesh(cube, shade, meshes.length);
        meshes.forEach((mesh, index) => {
            batch.setMatrixAt(index, mesh.matrixWorld);
            mesh.removeFromParent();
        });
        scene.add(batch);
    }
    // Only stationary equipment casts into the cached shadow map.
    scene.traverse(mesh => {
        if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
        mesh.receiveShadow = true;
        mesh.castShadow = !mesh.isInstancedMesh && mesh.position.y < 5;
    });
    finishDeck(scene);
    const core = reactor(scene);
    core.platform.userData.station = 'core';
    const flow = dataStreams(scene);

    const crew = codingCrew(scene);
    function animate(time, arrival, ...interaction) {
        crew(time, ...interaction);
        flow(time);
        core.housing.position.y = 2.17 + Math.sin(time * 1.7) * .10;
        core.housing.rotation.y = time * .38;
        core.crystal.rotation.set(time * .18, time * -.34, time * .12);
        core.cloud.rotation.y = -time * .29;
        core.rings[0].rotation.set(Math.PI / 2.35, time * .48, time * .28);
        core.rings[1].rotation.set(time * .32, .56, -time * .43);
        core.rings[2].rotation.set(-.65, -.62 + time * .37, time * .30);
        core.pulse.material.opacity = .45 + Math.sin(time * 2.5) * .09 + arrival * .40;
        core.housing.scale.setScalar(1 + arrival * .13);
        fill.intensity = 39 + arrival * 21;
        side.intensity = 30 + arrival * 29;
    }
    animate(0, 0, false, 0, 0);
    return { scene, animate, ready:crew.ready };
}

// The crew shares the desk's navigation target, but has its own hover volume.
function codingCrew(scene) {
    const crew = group(scene, 2.42, 0, -.28);
    crew.userData.station = 'operator';
    crew.rotation.y = -.26;
    crew.scale.setScalar(1.49);
    const {black, dark, cyan, violet, steel} = palette;
    const shell = material(0xc1d5ef,.23,.34);
    shell.emissive.setHex(0x415575);
    const sphere = new THREE.SphereGeometry(1,20,14);
    function oval(parent, mat, x,y,z,w,h,d) {
        const mesh = new THREE.Mesh(sphere,mat);
        mesh.scale.set(w,h,d);
        mesh.position.set(x,y,z);
        parent.add(mesh);
        return mesh;
    }
    const desk = group(crew,.22,0,.08);
    desk.rotation.y=-2.36;
    drum(desk,black,.305,.044,.027);
    drum(desk,steel,.05,.36,.2);
    box(desk,dark,[.49,.089,.48],[0,.37,0]);
    box(desk,black,[.48,.63,.078],[0,.65,-.18]).rotation.x=-.12;
    box(desk,cyan,[.32,.012,.01],[0,.906,-.257]);
    box(desk,steel,[1.64,.048,.62],[0,.672,.559]);
    box(desk,black,[.52,.022,.18],[0,.714,.41]);
    for(let i=0;i<4;i++)box(desk,cyan,[.44,.003,.006],[0,.726,.35+i*.035]);
    const scans=[];
    for(const s of [-1,0,1]){
        if(s)box(desk,dark,[.056,.66,.49],[s*.73,.33,.56]);
        const display=group(desk,s*.51,1.024,s?.6:.733);
        display.rotation.y=Math.PI+s*.47;
        box(display,black,[.545,.345,.025],[0,0,0]);
        box(display,dark,[.04,.18,.04],[0,-.24,-.023]);
        const map=texture(ctx=>{
            ctx.fillStyle='#061429';ctx.fillRect(0,0,512,304);
            ctx.font='bold 25px monospace';ctx.fillStyle='#96fff4';
            ctx.fillText(['AGENT.PY','WORKSPACE','TESTS.PY'][s+1],22,36);
            ctx.font='19px monospace';
            const lines=['from agent import Runner','','def process(task):','    plan = agent.plan(task)','    return plan.run()','','for job in queue:','    process(job)','    log.info(job.id)'];
            lines.forEach((line,i)=>{
                ctx.fillStyle=['#c6a1ff','#87feec','#9bcaff'][i%3];
                ctx.fillText(s===1?'  ✓  test_case_'+(i+1):line,20,69+i*25);
            });
        },512,304);
        surface(display,map,.522,.316,[0,0,.014]);
        scans.push(box(display,s===1?violet:cyan,[.48,.003,.001],[0,0,.016]));
    }
    const light=new THREE.PointLight(0x70eaff,1.7,2.1);
    light.position.set(-.32,1.39,.36);
    desk.add(light);
    const moving=[];
    // MakeHuman CC0 mesh posed in Blender. Bake a wrist and head motion
    // target once at load, leaving per-frame interpolation to the GPU.
    const ready=import('../vendor/three/gltf.min.js').then(async ({GLTFLoader})=>{
        const model=await new GLTFLoader().loadAsync('/static/operator/developer.glb');
        model.scene.updateMatrixWorld(true);
        model.scene.traverse(part=>{
            if(!part.isMesh)return;
            const geometry=part.geometry.clone().applyMatrix4(part.matrixWorld);
            geometry.translate(0,-.355,0);
            const v=geometry.attributes.position;
            const typed=v.clone(),turn=v.clone();
            for(let i=0;i<v.count;i++){
                const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
                if(y>.65 && y<.83 && z>.15)
                    typed.setY(i,y+Math.sign(x)*.019*Math.min(1,(z-.15)*4));
                const angle=-.86*THREE.MathUtils.smoothstep(y,1.02,1.15);
                turn.setXYZ(i,x*Math.cos(angle)-z*Math.sin(angle),y,x*Math.sin(angle)+z*Math.cos(angle));
            }
            geometry.morphAttributes.position=[typed,turn];
            const mesh=new THREE.Mesh(geometry,part.material);
            desk.add(mesh);
            moving.push(mesh);
        });
    }).catch(error=>console.warn('Developer model unavailable',error));
    const bots=[];
    for(const s of [-1,1]){
        const tint=s<0?cyan:violet;
        const color=s<0?'#75fff4':'#be92ff';
        const bot = group(crew,s*.75,1.6,.14);
        oval(bot,shell,0,0,0,.184,.143,.134);
        oval(bot,black,0,0,.06,.159,.11,.105);
        for (const x of [-.052,.052]) oval(bot,tint,x,0,.159,.015,.031,.009);
        torus(bot,.097,.009,tint,[0,-.153,0]).rotation.x = Math.PI/2;
        glow(bot,s<0?0x45ffff:0xbb77ff,.44,.56,[0,-.17,0],.22);
        bot.userData.station='operator';
        bot.userData.agent=s<0?'code':'test';
        const map = texture(ctx=>{
            ctx.fillStyle='#07152c';
            ctx.fillRect(0,0,512,180);
            ctx.fillStyle=color;
            ctx.fillRect(0,0,512,7);
            ctx.font='bold 41px monospace';
            ctx.fillText(s<0?'01  /  CODE':'02  /  TEST',24,66);
            ctx.fillStyle='#eefaff';
            ctx.font='36px monospace';
            ctx.fillText('NVIDIA NIM',24,135);
        },512,180);
        const panel = surface(bot,map,.92,.323,[0,.374,0]);
        bot.scale.setScalar(.55);
        bots.push({s,bot,panel});
    }
    let mix=0;
    function update(time,focus,x,delta){
        mix+=(Number(focus)-mix)*(1-Math.exp(-6*delta));
        light.intensity=1.1+mix*1.45;
        for(const mesh of moving){
            mesh.morphTargetInfluences[0]=.5+.49*Math.sin(time*16)*(1-.7*mix);
            mesh.morphTargetInfluences[1]=mix*(.87+.12*x)+.07*Math.sin(time*1.8);
        }
        scans.forEach((scan,i)=>scan.position.y=.105-((time*(.13+mix*.3)+i*.09)%.23));
        for(const {s,bot,panel} of bots){
            bot.position.set(s*(.69+.027*mix),1.32+.044*Math.sin(time*2.9+s)+mix*.095,.12+.12*mix);
            bot.rotation.y=-s*.29*(1-mix);
            panel.visible=mix>.015;
            panel.scale.setScalar(mix);
        }
    }
    update.ready=ready;
    return update;
}
