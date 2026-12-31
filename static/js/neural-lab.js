const lab = document.querySelector('[data-lab]');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const compactView = window.matchMedia('(max-width: 650px)');

const stations = {
    modeling: {
        label: 'Agent-Based Modeling', eye: [-1.7, 3.12, -2.9], target: [-3.05, 3.2, -7.7],
        mobileTarget: [-1.95, 3.6, -7.65], anchor: [-1.95, 4.62, -7.65],
    },
    entry: {
        label: 'Entry view', eye: [-1.30, 3.48, 10.2], target: [-1.35, 2.23, -3.25],
        mobileEye: [0, 3.15, 10.5], mobileTarget: [.6, 2.18, -3.15],
    },
    vault: {
        label: 'Project vault', eye: [-2.2, 2.74, 3.78], target: [-5.25, 1.92, -3.78],
        mobileTarget: [-3.9, 1.85, -3.15], anchor: [-3.98, 2.6, -2.45],
    },
    core: {
        label: 'Neural core', eye: [-.5, 2.66, 4.30], target: [-.14, 2.21, -2.19],
        mobileTarget: [.75, 2.17, -2.63], anchor: [.75, 3.87, -2.65],
    },
    operator: {
        label: 'Operator desk', eye: [1.74, 2.34, 3.34], target: [2.21, 1.05, -2.04],
        mobileTarget: [1.85, 1.34, -2.8], anchor: [5.27, 2.53, -2.35],
    },
    uplink: {
        label: 'Contact uplink', eye: [3.21, 2.97, .93], target: [4.46, 2.24, -7.54],
        mobileTarget: [5.55, 2.48, -7.19], anchor: [5.61, 4.47, -7.36],
    },
};

function attachControls() {
    const panel = lab.querySelector('[data-lab-panel]');
    const panels = [...panel.querySelectorAll('[data-panel]')];
    const buttons = [...lab.querySelectorAll('[data-visit]')];
    const close = panel.querySelector('.lab-panel-close');
    const label = lab.querySelector('[data-camera-label]');
    const replay = lab.querySelector('[data-replay-lab]');
    const motionButton = lab.querySelector('[data-toggle-motion]');
    let selection = 'entry';
    let lastTrigger;
    let navigation;
    const film = lab.closest('[data-dive]');
    let lastDive = 0;

    // Scrolling through the pinned room flies the camera into the neural core.
    function scrollDive() {
        if (!film || motionPreference.matches || 'plain' in document.documentElement.dataset) return;
        const pinned = parseFloat(getComputedStyle(lab).top) || 0;
        // The room may already sit slightly above its pinned position at rest.
        const top = film.getBoundingClientRect().top;
        const rest = Math.max(0, pinned - (top + window.scrollY));
        const travel = (pinned - top - rest) / window.innerHeight;
        const dive = Math.min(1, Math.max(0, travel / 1.4));
        const fade = Math.min(1, Math.max(0, (travel - 1.3) / .28));
        if (dive === lastDive && fade === Number(lab.dataset.fade || 0)) return;
        if (dive > .05 && dive > lastDive && (selection !== 'entry' || lab.dataset.mode)) visit('entry');
        lastDive = dive;
        lab.dataset.fade = fade;
        lab.style.setProperty('--dive', dive.toFixed(4));
        lab.style.setProperty('--fade', fade.toFixed(4));
        lab.toggleAttribute('data-diving', dive > .06);
        lab.toggleAttribute('data-gone', fade === 1);
        navigation?.dive(dive, fade === 1);
    }
    window.addEventListener('scroll', scrollDive, { passive: true });

    // The cue plays the whole opening: a steady scroll that any input hands back.
    const cue = lab.querySelector('[data-play-intro]');
    let playing = 0;
    const stopIntro = () => { cancelAnimationFrame(playing); playing = 0; };
    cue?.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        // The name comes later in the page than this inline script.
        const destination = document.getElementById('name');
        if (!destination || motionPreference.matches || 'plain' in document.documentElement.dataset) return;
        event.preventDefault();
        stopIntro();
        const from = window.scrollY;
        const box = destination.getBoundingClientRect();
        const distance = box.top + box.height / 2 - window.innerHeight / 2;
        const started = performance.now();
        const step = now => {
            const t = Math.min(1, (now - started) / 6200);
            // Creep in, accelerate through the core, then settle on the name.
            const eased = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
            window.scrollTo({ top: from + distance * (.35 * t + .65 * eased), behavior: 'instant' });
            if (t < 1) playing = requestAnimationFrame(step);
            else { playing = 0; destination.focus({ preventScroll: true }); }
        };
        playing = requestAnimationFrame(step);
    });
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        window.addEventListener(type, () => { if (playing) stopIntro(); }, { passive: true });
    }
    window.addEventListener('resize', scrollDive);
    scrollDive();

    function visit(station, trigger = null, restoreFocus = false) {
        if (trigger) {
            lastTrigger = trigger.hasAttribute('data-hotspot')
                ? lab.querySelector(`.lab-dock [data-visit="${station}"]`)
                : trigger;
        }
        if (station === 'vault' && navigation?.openProjects()) {
            panel.hidden = true;
            delete lab.dataset.station;
            selection = 'entry';
            return;
        }
        selection = station;
        const atEntry = station === 'entry';
        if (!atEntry && lastDive > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
        label.textContent = stations[station].label;
        if (atEntry) delete lab.dataset.station;
        else lab.dataset.station = station;

        for (const element of panels) element.hidden = element.dataset.panel !== station;
        for (const button of buttons) {
            if (button.closest('.lab-dock') && button.dataset.visit === station) button.setAttribute('aria-current', 'true');
            else button.removeAttribute('aria-current');
        }

        panel.hidden = atEntry;
        navigation?.move(station);
        if (restoreFocus && lastTrigger) lastTrigger.focus({ preventScroll: true });
        else if (trigger && !atEntry) close.focus({ preventScroll: true });
    }

    for (const button of buttons) {
        button.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            visit(button.dataset.visit, button);
        });
    }
    close.addEventListener('click', () => visit('entry', null, true));
    lab.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            event.preventDefault();
            visit('entry', null, true);
        }
    });
    panel.querySelector('[data-lab-chat]').addEventListener('click', event => {
        const assistant = document.getElementById('chat-toggle');
        if (!assistant || assistant.hidden) return;
        event.preventDefault();
        assistant.click();
    });
    replay.addEventListener('click', () => {
        visit('entry');
        navigation?.replay();
    });
    motionButton.addEventListener('click', () => navigation?.toggleMotion());

    return {
        connect(sceneNavigation) {
            navigation = sceneNavigation;
            if (selection !== 'entry') navigation.move(selection);
            navigation.dive(lastDive, lab.hasAttribute('data-gone'));
            if (selection === 'entry' && !lastDive) navigation.replay();
        },
    };
}

// The primary script has no module graph or dynamic imports. Older browsers
// and stale module caches can start the complete scene in one request.
function roomScript(url) {
    return new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=url;
        script.async=true;
        script.onload=()=>window.PortfolioRoom?.buildLab
            ? resolve(window.PortfolioRoom) : reject(new Error('Room bundle did not initialize'));
        script.onerror=()=>reject(new Error('Room script unavailable'));
        document.head.appendChild(script);
    });
}

async function loadRoom() {
    const url='/static/js/room-v1.min.js';
    const primary=roomScript(url);
    let timer;
    try {
        return await Promise.race([primary,new Promise((_,reject)=>{
            timer=setTimeout(()=>reject(new Error('Slow room request')),8000);
        })]);
    } catch {
        // Keep the first request alive on slow connections. The source modules
        // also work if a proxy or browser has blocked the bundled asset.
        const modules=Promise.all([
            import('/static/js/lab-environment.js'),
            import('/static/vendor/three/three.module.min.js'),
            import('/static/js/gallery.js'),
        ]).then(([environment,three,projects])=>({...three,...environment,...projects}));
        try {
            return await Promise.any([primary,modules]);
        } catch {
            return roomScript(url+'?recover=1');
        }
    } finally {
        clearTimeout(timer);
    }
}

async function initializeLab() {
    if (!lab) return;
    const controls = attachControls();
    const canvas = lab.querySelector('[data-lab-canvas]');
    const poster = lab.querySelector('.lab-poster');
    const video = poster.querySelector('video');
    const status = lab.querySelector('[data-room-status]');
    const retry = lab.querySelector('[data-room-retry]');
    const markers = lab.querySelectorAll('[data-hotspot]');
    const points = {vault:[.35,.48], modeling:[.48,.28], core:[.59,.37], operator:[.79,.46], uplink:[.75,.28]};
    function positionPreview() {
        if (lab.hasAttribute('data-webgl')) return;
        const w=lab.clientWidth, h=lab.clientHeight;
        const width=Math.max(w,h*16/9), height=width*9/16;
        for (const button of markers) {
            const [x,y]=points[button.dataset.hotspot];
            const left=(w-width)*.65+x*width;
            button.hidden = left<Math.max(310,w*.28) || left>w-65;
            button.style.transform='translate('+left+'px,'+((h-height)/2+y*height)+'px) translate(-50%,-50%)';
        }
    }
    function playPreview() {
        if (motionPreference.matches || lab.hasAttribute('data-webgl') || document.hidden) {
            video.pause();
            return;
        }
        if (!video.src) video.src=video.dataset.src;
        video.play().catch(()=>{ /* The current room poster stays visible under autoplay restrictions. */ });
    }
    function unavailable(message) {
        status.textContent=message;
        retry.hidden=false;
        positionPreview();
        playPreview();
    }
    canvas.addEventListener('lab-render-error',()=>unavailable('3D rendering unavailable'));
    retry.onclick=()=>location.reload();
    lab.addEventListener('pointerdown', () => {
        if (video.paused && !lab.hasAttribute('data-webgl')) playPreview();
    }, {passive:true});
    positionPreview();
    window.addEventListener('resize',positionPreview);
    document.addEventListener('visibilitychange',playPreview);
    motionPreference.addEventListener('change',playPreview);
    const slow = setTimeout(()=>{
        if (retry.hidden && !lab.hasAttribute('data-webgl')) unavailable('3D is taking longer');
    },12000);
    const previewTimer=setTimeout(playPreview,650);
    canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>{
        if (!lab.hasAttribute('data-webgl')) unavailable('3D paused');
    },0));
    new MutationObserver(()=>{
        if (!lab.hasAttribute('data-webgl')) return;
        clearTimeout(slow);
        clearTimeout(previewTimer);
        video.pause();
        retry.hidden=true;
    }).observe(lab,{attributes:true,attributeFilter:['data-webgl']});
    let lastPointer;
    function preview(event) {
        if (motionPreference.matches || event.pointerType !== 'mouse') return;
        lastPointer=event;
        if (lab.hasAttribute('data-webgl')) return;
        const rect = lab.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        poster.style.translate=(-x*rect.width*.044)+'px '+(-y*rect.height*.04)+'px';
        poster.style.rotate=(-x*.48)+'deg';
        poster.style.setProperty('--pointer-x', (50+x*100)+'%');
        poster.style.setProperty('--pointer-y', (50+y*100)+'%');
    }
    lab.addEventListener('pointermove',preview,{passive:true});
    lab.addEventListener('pointerleave',()=>{
        lastPointer=null;
        poster.style.translate='';
        poster.style.rotate='';
    });
    try {
        // Paint the interactive shell before asking the browser for a GPU context.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const context = canvas.getContext('webgl2', {alpha:false, antialias:!compactView.matches && devicePixelRatio<2})
            || canvas.getContext('webgl2', {antialias:false});
        if (!context) return unavailable('WebGL 2 unavailable');

        const room=await loadRoom();
        const sceneNavigation=await setupScene(room,room.buildLab(compactView.matches),context,room.gallery);
        controls.connect(sceneNavigation);
        if (lastPointer) sceneNavigation.track(lastPointer);
    } catch (error) {
        unavailable('3D failed to load');
        console.warn('The WebGL scene could not load.', error);
    }
}

async function setupScene(THREE, labWorld, context, gallery) {
    const canvas = lab.querySelector('[data-lab-canvas]');
    const viewport = lab.querySelector('[data-viewport]');
    const replayControl = lab.querySelector('[data-replay-lab]');
    const motionControl = lab.querySelector('[data-toggle-motion]');
    const hint = lab.querySelector('[data-look-hint]');
    const hotspots = [...lab.querySelectorAll('[data-hotspot]')].map(button => ({
        button, anchor: new THREE.Vector3(...stations[button.dataset.hotspot].anchor),
    }));
    const renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const camera = new THREE.PerspectiveCamera(50, 1, .1, 65);
    const eye = new THREE.Vector3();
    const target = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const startEye = new THREE.Vector3();
    const startRotation = new THREE.Quaternion();
    const endRotation = new THREE.Quaternion();
    const rotationMatrix = new THREE.Matrix4();
    const nextEye = new THREE.Vector3();
    const nextTarget = new THREE.Vector3();
    const lookOffset = new THREE.Vector2();
    const restingLook = new THREE.Vector2();
    const lookGoal = new THREE.Vector2();
    let bounds;
    let position = 'entry';
    let frame = 0;
    let lastRender = 0;
    let sceneTime = 0;
    let focusPull = 0;
    let movingSince = 0;
    let duration = 0;
    let arriving = false;
    let paused = false;
    let inView = true;
    let lost = false;
    let drag;
    let wake = true;
    let dive = 0;
    let idle = 0;
    let lured = !lab.closest('[data-dive]');
    let gone = false;
    const coreEye = new THREE.Vector3();
    const coreTarget = new THREE.Vector3(.75, 2.2, -2.65);
    const plungeRotation = new THREE.Quaternion();

    let projects=[];
    try {
        const catalog=JSON.parse(document.getElementById('exhibits')?.textContent || '[]');
        if (Array.isArray(catalog)) projects=catalog;
    } catch (error) {
        console.warn('Project catalog could not be read',error);
    }
    const screens = gallery(labWorld.scene, projects);
    const walkButton = lab.querySelector('.walk-toggle');
    const walking = lab.querySelector('.walking');
    const exhibit = lab.querySelector('.exhibit');
    const keys = new Set();
    let yaw = Math.PI;
    let pitch = 0;
    let current = -1;
    const ray = new THREE.Raycaster();
    const cursor = new THREE.Vector2(5,5);
    const crewCenter = new THREE.Vector3();
    const pointer = new THREE.Vector2();
    function pick(event) {
        const rect = canvas.getBoundingClientRect();
        pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
        ray.setFromCamera(pointer,camera);
        for (const hit of ray.intersectObjects(labWorld.scene.children,true)) {
            if (!hit.object.isMesh || hit.object.material.transparent) continue;
            let object=hit.object;
            while (object && !object.userData.station && object.userData.project === undefined) object=object.parent;
            return object?.userData;
        }
    }

    function display(index) {
        if (!screens.length) return;
        current=(index+screens.length)%screens.length;
        const {screen,front}=screens[current];
        const distance=Math.max(4.15,5.2/(2*camera.aspect*Math.tan(camera.fov*Math.PI/360)));
        stations.display={eye:screen.position.clone().addScaledVector(front,distance).toArray(),target:screen.position.toArray()};
        exhibit.querySelector('a').href=projects[current].url;
        enterMode('display');
    }
    function enterMode(name) {
        keys.clear();
        lab.dataset.mode=name;
        walking.hidden=name!=='walk';
        exhibit.hidden=name!=='display';
        walkButton.textContent=name==='entry'?'Walk inside':'Overview';
        if (name==='walk') {
            yaw=Math.PI;
            pitch=0;
            stations.walk={eye:[0,2,17],target:[0,2,25]};
        }
        lab.querySelector('[data-camera-label]').textContent=name==='walk'?'Gallery':name==='display'?'Project':'Entry view';
        move(name);
    }
    walkButton.onclick=()=>enterMode(position==='entry'?'walk':'entry');
    exhibit.querySelectorAll('[data-cycle]').forEach(button=>{
        button.onclick=()=>display(current+Number(button.dataset.cycle));
    });
    exhibit.querySelector('[data-return]').onclick=()=>enterMode('entry');
    for (const button of walking.querySelectorAll('button')) {
        button.onpointerdown=event=>{
            button.setPointerCapture(event.pointerId);
            keys.add(button.dataset.step);
            requestRender();
        };
        button.onlostpointercapture=()=>keys.delete(button.dataset.step);
    }
    window.addEventListener('keydown',event=>{
        if (document.querySelector('dialog[open]') || !inView || event.metaKey || event.ctrlKey) return;
        if (event.key==='Escape' && ['walk','display'].includes(position)) enterMode('entry');
        const key=event.key.toLowerCase();
        if (position==='walk' && ['w','a','s','d','arrowleft','arrowright'].includes(key)) {
            event.preventDefault();
            keys.add(key);
            requestRender();
        }
    });
    window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
    window.addEventListener('blur',()=>keys.clear());
    function walk(delta) {
        const axis=(positive,negative)=>Number(keys.has(positive))-Number(keys.has(negative));
        yaw+=axis('arrowright','arrowleft')*delta*1.7;
        const ahead=axis('w','s'), side=axis('d','a');
        const step=delta*5/Math.max(1,Math.hypot(ahead,side));
        const z=THREE.MathUtils.clamp(eye.z+step*(side*Math.sin(yaw)-ahead*Math.cos(yaw)),-7.9,34.7);
        const width=z>16.6?12.1:7.1;
        const x=THREE.MathUtils.clamp(eye.x+step*(side*Math.cos(yaw)+ahead*Math.sin(yaw)),-width,width);
        const blocked=Math.hypot(x-2.42,z+.28)<.85 || Math.hypot(x-.75,z+2.65)<2.2 ||
            (z>-3.9 && z<-.15 && (Math.abs(x+3.93)<2 || Math.abs(x-5.35)<2)) ||
            (z< -5.7 && (x< -3.7 || x>2));
        if (!blocked && !(Math.abs(eye.x)>7.1 && z<=16.6)) eye.set(x,2,z);
        target.set(eye.x+Math.sin(yaw),eye.y+pitch,eye.z-Math.cos(yaw));
    }

    function motionAllowed() {
        return !paused && !motionPreference.matches;
    }

    function coordinates(name) {
        const station = stations[name];
        nextEye.set(...(compactView.matches && station.mobileEye ? station.mobileEye : station.eye));
        nextTarget.set(...(compactView.matches && station.mobileTarget ? station.mobileTarget : station.target));
    }

    function requestRender() {
        wake = true;
        if (!frame && inView && !lost && !document.hidden) frame = requestAnimationFrame(render);
    }

    labWorld.ready?.then(requestRender);

    function updateControls() {
        const enabled = motionAllowed();
        motionControl.hidden = motionPreference.matches || lost;
        replayControl.hidden = motionPreference.matches || lost;
        walkButton.hidden = hint.hidden = lost;
        motionControl.textContent = enabled ? 'Ⅱ' : '▶';
        motionControl.setAttribute('aria-label', enabled ? 'Pause room motion' : 'Resume room motion');
        motionControl.setAttribute('aria-pressed', String(!enabled));
        motionControl.title = enabled ? 'Pause room motion' : 'Resume room motion';
    }

    function resize() {
        const rect = viewport.getBoundingClientRect();
        const enclosing = lab.getBoundingClientRect();
        bounds = { width: rect.width, height: rect.height, x: rect.left - enclosing.left, y: rect.top - enclosing.top };
        if (!rect.width || !rect.height) return;
        camera.aspect = rect.width / rect.height;
        camera.fov = compactView.matches ? 59 : 50;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2, Math.sqrt(1700000 / (rect.width * rect.height))));
        renderer.setSize(rect.width, rect.height, false);
        if (position === 'walk') return requestRender();
        if (position === 'display') return display(current);
        coordinates(position);
        if (!movingSince) {
            eye.copy(nextEye);
            target.copy(nextTarget);
        }
        requestRender();
    }

    function updateHotspots() {
        for (const { button, anchor } of hotspots) {
            projected.copy(anchor).project(camera);
            const x = bounds.x + (projected.x * .5 + .5) * bounds.width;
            const y = bounds.y + (-projected.y * .5 + .5) * bounds.height;
            const visible = !compactView.matches && position === 'entry'
                && projected.z < 1 && Math.abs(projected.x) < .94 && Math.abs(projected.y) < .78
                && (x > bounds.width * .29 || button.dataset.hotspot === 'vault');
            if (button.hidden === visible) button.hidden = !visible;
            if (visible) button.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-50%)`;
        }
    }

    function render(now) {
        frame = 0;
        if (!inView || lost || gone || document.hidden || !bounds?.width) return;

        const isMoving = movingSince > 0;
        const interval = isMoving || drag || keys.size || dive || idle > 3 ? 0 : 31;
        if (wake || now - lastRender >= interval) {
            const delta = lastRender ? Math.min((now - lastRender) / 1000, .06) : 0;
            // Until the first scroll, an idle camera leans toward the core and
            // back, showing that the room can be entered.
            if (lured || dive || isMoving || drag || position !== 'entry' || !motionAllowed()) idle = 0;
            else idle += delta;
            const lean = idle > 3 ? Math.sin(Math.PI * Math.min(1, (idle - 3) / 2.6)) ** 2 : 0;
            if (idle > 5.6) idle = -2.5;
            lab.toggleAttribute('data-luring', lean > .05);
            const depth = Math.max(dive, lean * .2);
            if (motionAllowed()) sceneTime += delta * (1 + depth * depth * 7);
            let burst = 0;
            let easing = 1;
            if (isMoving) {
                const progress = THREE.MathUtils.clamp((now - movingSince) / duration, 0, 1);
                easing = progress * progress * (3 - 2 * progress);
                eye.lerpVectors(startEye, nextEye, easing);
                eye.y += .45 * Math.sin(Math.PI * easing);
                target.copy(nextTarget);
                if (arriving) burst = Math.sin(progress * Math.PI) ** 4;
                if (progress === 1) {
                    movingSince = 0;
                    arriving = false;
                    delete lab.dataset.arrival;
                }
            }

            if (position==='walk' && !movingSince) walk(delta);
            if (position==='display' && movingSince && motionAllowed()) {
                camera.fov=(compactView.matches ? 59 : 50)+5*Math.sin(Math.PI*easing);
            } else camera.fov=compactView.matches ? 59 : 50;
            camera.fov -= 3.6 * focusPull;
            camera.updateProjectionMatrix();
            if (motionAllowed()) lookOffset.lerp(lookGoal, .20);
            else lookOffset.copy(lookGoal);
            camera.position.copy(eye);
            camera.position.x += lookOffset.x * .66;
            camera.position.y += lookOffset.y * .29;
            cameraTarget.set(target.x + lookOffset.x * 1.3, target.y + lookOffset.y * .9, target.z);
            cameraTarget.x += .36 * focusPull;
            // Interpolate orientation directly so a 180-degree turn never flips at the midpoint.
            if (isMoving) camera.quaternion.slerpQuaternions(startRotation, endRotation, easing);
            else camera.lookAt(cameraTarget);
            if (depth > 0) {
                // Creep, then fall: orbit a quarter turn while the lens opens up.
                const fall = depth * depth * (3 - 2 * depth);
                const plunge = Math.pow(depth, 2.2);
                const angle = -.95 * Math.sin(Math.PI * Math.min(1, depth * 1.05)) * (1 - plunge * .4);
                const reach = THREE.MathUtils.lerp(camera.position.distanceTo(coreTarget), .62, plunge);
                coreEye.set(
                    coreTarget.x + Math.sin(angle) * reach,
                    coreTarget.y + (1 - plunge) * 1.5,
                    coreTarget.z + Math.cos(angle) * reach,
                );
                const shake = motionAllowed() ? Math.max(0, depth - .45) * .16 : 0;
                camera.position.lerp(coreEye, fall);
                camera.position.x += Math.sin(now * .061) * shake;
                camera.position.y += Math.sin(now * .083 + 1) * shake;
                plungeRotation.setFromRotationMatrix(rotationMatrix.lookAt(camera.position, coreTarget, camera.up));
                camera.quaternion.slerp(plungeRotation, Math.min(1, depth * 2.6));
                camera.rotateZ(Math.sin(depth * Math.PI) * .13);
                camera.fov += 46 * plunge;
                camera.updateProjectionMatrix();
                burst = Math.max(burst, depth * depth * 5.5);
            }
            renderer.toneMappingExposure = 1.3 + depth * depth * 1.6;
            camera.updateMatrixWorld();

            crewCenter.set(2.42,1.47,-.28).applyMatrix4(camera.matrixWorldInverse);
            const radius = 1.38 * camera.projectionMatrix.elements[5] / -crewCenter.z;
            crewCenter.applyMatrix4(camera.projectionMatrix);
            const offset = (cursor.x-crewCenter.x)*camera.aspect;
            const nearCrew = radius>0 && Math.abs(offset)<radius && Math.abs(cursor.y-crewCenter.y)<radius;
            const pull = position==='entry' && !dive && !isMoving && nearCrew && !compactView.matches;
            focusPull = motionAllowed() ? focusPull + (Number(pull)-focusPull)*(1-Math.exp(-5*delta)) : 0;
            labWorld.animate(sceneTime, burst, motionAllowed() && (position==='operator' || nearCrew),
                nearCrew ? offset/radius*.7 : 0, motionAllowed()?delta:0);
            try {
                renderer.render(labWorld.scene, camera);
            } catch (error) {
                lost = true;
                delete lab.dataset.webgl;
                updateControls();
                canvas.dispatchEvent(new Event('lab-render-error'));
                console.warn('Room rendering stopped',error);
                return;
            }
            if (!lab.hasAttribute('data-webgl')) lab.dataset.webgl = '';
            updateHotspots();
            lastRender = now;
            wake = false;
        }

        if (motionAllowed() || movingSince || keys.size || wake) frame = requestAnimationFrame(render);
    }

    function move(name, playArrival = false) {
        if (!['walk','display'].includes(name)) {
            delete lab.dataset.mode;
            exhibit.hidden = walking.hidden = true;
            walkButton.textContent = 'Walk inside';
            keys.clear();
        }
        position = name;
        coordinates(name);
        restingLook.set(0, 0);
        lookGoal.set(0, 0);
        const enableMotion = motionAllowed();
        if (!enableMotion || lost) {
            movingSince = 0;
            arriving = false;
            delete lab.dataset.arrival;
            eye.copy(nextEye);
            target.copy(nextTarget);
        } else {
            startEye.copy(eye);
            startRotation.copy(camera.quaternion);
            endRotation.setFromRotationMatrix(rotationMatrix.lookAt(nextEye, nextTarget, camera.up));
            arriving = playArrival;
            if (arriving) {
                startEye.add(new THREE.Vector3(-2.8, 1.32, 6.1));
                startRotation.setFromRotationMatrix(rotationMatrix.lookAt(startEye, nextTarget, camera.up));
                lab.dataset.arrival = '';
            } else {
                delete lab.dataset.arrival;
            }
            movingSince = performance.now();
            duration = arriving ? 2600 : THREE.MathUtils.clamp(740 + startEye.distanceTo(nextEye) * 30, 850, 1450);
        }
        requestRender();
    }

    function stopMotion() {
        if (!motionAllowed() && position !== 'walk') move(position);
        updateControls();
        requestRender();
    }

    // Preserve the drag position while adding subtle mouse-driven camera movement.

    function track(event) {
        const area = canvas.getBoundingClientRect();
        cursor.set(2*(event.clientX-area.left)/area.width-1,1-2*(event.clientY-area.top)/area.height);
        if (position==='walk' || position==='display') return;
        if (drag || event.pointerType !== 'mouse' || !motionAllowed() || lost) return;
        const rect = lab.getBoundingClientRect();
        lookGoal.set(
            restingLook.x + ((event.clientX - rect.left) / rect.width - .5) * 1.15,
            restingLook.y + (.5 - (event.clientY - rect.top) / rect.height) * .68,
        );
    }
    lab.addEventListener('pointermove',track,{passive:true});
    lab.addEventListener('pointerleave', () => { cursor.set(5,5); lookGoal.copy(restingLook); });

    function releaseDrag(event) {
        if (drag?.id !== event.pointerId) return;
        if (!drag.turned && event.type==='pointerup' && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6) {
            const hit=pick(event);
            if (hit?.project !== undefined) {
                if (position==='display' && current===hit.project) location.assign(projects[current].url);
                else display(hit.project);
            } else if (hit?.agent && position==='operator') {
                lab.querySelector('[data-agent="'+hit.agent+'"]')?.click();
            } else if (hit?.station) lab.querySelector('.lab-dock [data-visit="'+hit.station+'"]').click();
        }
        restingLook.copy(lookGoal);
        drag = null;
        delete lab.dataset.dragging;
    }
    viewport.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag || lost) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: lookGoal.x, vertical: lookGoal.y };
        viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        lab.dataset.dragging = '';
        if (position==='walk') {
            yaw+=(drag.x-event.clientX)*.006;
            pitch=THREE.MathUtils.clamp(pitch+(event.clientY-drag.y)*.004,-.8,.8);
            drag.x=event.clientX;
            drag.y=event.clientY;
            drag.turned=true;
            requestRender();
            return;
        }
        if (position==='display') return;
        lookGoal.set(
            THREE.MathUtils.clamp(drag.horizontal + (drag.x - event.clientX) / 110, -2.45, 2.45),
            THREE.MathUtils.clamp(drag.vertical + (event.clientY - drag.y) / 105, -1.45, 1.45),
        );
        requestRender();
    }, { passive: true });
    viewport.addEventListener('pointerup', releaseDrag);
    viewport.addEventListener('pointercancel', releaseDrag);
    viewport.addEventListener('lostpointercapture', releaseDrag);

    lab.addEventListener('pointermove', () => { if (idle > 0 && idle < 3) idle = 0; }, { passive: true });
    motionPreference.addEventListener('change', stopMotion);
    compactView.addEventListener('change', resize);
    const resizeObserver = new ResizeObserver(resize);
    // Render the visible room first. Off-camera gallery shaders can wait.
    resizeObserver.observe(viewport);
    const visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) requestRender();
    });
    visibility.observe(lab);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(frame);
            frame = 0;
            lastRender = 0;
        } else requestRender();
    });

    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        lost = true;
        delete lab.dataset.webgl;
        for (const { button } of hotspots) button.hidden = true;
        updateControls();
    });
    canvas.addEventListener('webglcontextrestored', () => {
        lost = false;
        renderer.shadowMap.needsUpdate = true;
        updateControls();
        resize();
    });

    coordinates('entry');
    eye.copy(nextEye);
    target.copy(nextTarget);
    resize();
    updateControls();
    return {
        move, track,
        dive(amount, finished) {
            dive = amount;
            if (amount) lured = true;
            gone = finished;
            requestRender();
        },
        openProjects() {
            if (!screens.length || lost) return false;
            display(0);
            return true;
        },
        replay() { move('entry', true); },
        toggleMotion() {
            paused = !paused;
            stopMotion();
        },
    };
}

initializeLab();
