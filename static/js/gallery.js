import * as T from '../vendor/three/three.module.min.js';

export function gallery(scene, projects) {
    const wall = new T.MeshStandardMaterial({color:0x263d56});
    const light = new T.MeshBasicMaterial({color:0x8ef6ed});
    const cube = new T.BoxGeometry();
    const screens = [];
    function block(size, position, material = wall) {
        const mesh = new T.Mesh(cube, material);
        mesh.scale.set(...size);
        mesh.position.set(...position);
        scene.add(mesh);
        return mesh;
    }
    // The exhibition hall continues behind the arrival camera.
    block([28,.2,20],[0,-.17,26]);
    block([28,.2,20],[0,7,26]);
    block([28,7,.3],[0,3.5,36]);
    for (const side of [-1,1]) {
        block([.3,7,20],[side*14,3.5,26]);
        block([6,7,.3],[side*11,3.5,16]);
        block([.3,6,2],[side*8.7,3,15.5]);
        for (const z of [18,23,28,33]) {
            block([.55,7,.6],[side*12.9,3.5,z]);
            block([.05,6,.1],[side*12.6,3.4,z],light);
            block([7,.08,.1],[side*6,6.7,z],light);
        }
        block([.065,.02,19],[side*3,.01,26],light);
    }
    const lights = new T.PointLight(0x769aff,160,24);
    lights.position.set(0,5,26);
    scene.add(lights);

    projects.forEach((project,index) => {
        const back = index < 3;
        const x = back ? 7-index*7 : index<6 ? -13 : 13;
        const z = back ? 35.5 : 20+(index%3)*5;
        const angle = back ? Math.PI : x<0 ? Math.PI/2 : -Math.PI/2;
        const front = new T.Vector3(Math.sin(angle),0,Math.cos(angle));
        const panel = block([4.65,2.8,.18],[x,2.45,z]);
        panel.rotation.y = angle;
        const canvas = document.createElement('canvas');
        canvas.width=960;
        canvas.height=540;
        const ctx=canvas.getContext('2d');
        const gradient=ctx.createLinearGradient(0,0,960,540);
        gradient.addColorStop(0,['#124963','#413773','#135250'][index%3]);
        gradient.addColorStop(1,'#060d1a');
        ctx.fillStyle=gradient;
        ctx.fillRect(0,0,960,540);
        ctx.fillStyle='#95fff0';
        ctx.font='bold 24px monospace';
        ctx.fillText((project.category || 'Project').toUpperCase(),48,65);
        function paragraph(text,y,size,limit) {
            ctx.font='700 '+size+'px Manrope, sans-serif';
            let line='';
            for (const word of text.split(/\s+/)) {
                if (ctx.measureText(line+word).width>864 && line) {
                    ctx.fillText(line,48,y,864);
                    y+=size*1.28;
                    line='';
                    if(y>limit) return;
                }
                line+=word+' ';
            }
            ctx.fillText(line,48,y,864);
        }
        ctx.fillStyle='white';
        paragraph(project.title,154,52,229);
        ctx.fillStyle='#d3e6fa';
        paragraph(project.summary || '',289,27,433);
        ctx.fillStyle='#91f8ec';
        ctx.font='bold 25px monospace';
        ctx.fillText('OPEN CASE STUDY  ↗',48,498);
        const map=new T.CanvasTexture(canvas);
        map.colorSpace=T.SRGBColorSpace;
        const screen=new T.Mesh(new T.PlaneGeometry(4.48,2.52),new T.MeshBasicMaterial({map,toneMapped:false}));
        screen.position.copy(panel.position).addScaledVector(front,.11);
        screen.rotation.y=angle;
        screen.userData.project=index;
        scene.add(screen);
        screens.push({screen,front});
    });
    return screens;
}
