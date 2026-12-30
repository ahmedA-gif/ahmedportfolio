// Rebuild from the repo root with the command in scripts/build-room.sh.
export { buildLab } from './lab-environment.js';
export { gallery } from './gallery.js';
export {
    Vector3, Vector2, Matrix4, Quaternion, Raycaster, MathUtils, WebGLRenderer,
    PerspectiveCamera, PCFShadowMap, ACESFilmicToneMapping,
} from '../vendor/three/three.module.min.js';
