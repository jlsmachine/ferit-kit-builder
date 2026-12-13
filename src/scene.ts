import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { ExtraItemId, FINISHES, FinishId, KitState } from './catalog';
import {
  FoamLayerPlan,
  FoamLayoutMode,
  FoamPlacementOverrides,
  HeadOrientationOverrides,
  LayerHandHoldConfig,
  PELICAN_1510,
  PackedPocket,
  computePelican1510Pack,
} from './casePacker';

export type CameraPreset = 'iso' | 'profile' | 'head' | 'coupler' | 'top';

export interface ImportedCadInfo {
  fileName: string;
  format: string;
  sizeMm: { x: number; y: number; z: number };
  triangles: number;
  meshCount: number;
}

export interface CadViewOptions {
  materialMode: 'original' | 'aluminum' | 'black' | 'chartreuse' | 'wireframe';
  attachToHandle: boolean;
  autoRotate: boolean;
}

interface ExplodablePart {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

// 1 Three.js unit = 10 inches (254 mm)
// Exact coordinates extracted from FT-HD195BK.step & Clearing_Head_(Assembly).step:
const HANDLE_LEN = 1.787; // Exact 17.870" mated pitch (19.170" male hole - 1.300" female hole)
const HANDLE_OA_LEN = 1.95; // Exact 19.500" overall FT-HD195BK length (female rim x=0 to male tip x=1.950)
const TUBE_RADIUS = 0.0625; // Exact 1.250" OD (31.75 mm) matching FT-HD195BK.step
const SPIGOT_RADIUS = 0.0525; // Exact 1.050" male spigot OD matching FT-HD195BK.step & Clearing Head bore
const COLLAR_RADIUS = 0.072;
const FEMALE_PIN_OFFSET = 0.13; // Exact 1.300" (33.02 mm) from FT-HD195BK female rim to 1/4" hole #59351
const MALE_PIN_OFFSET = 1.917; // Exact 19.170" from FT-HD195BK female rim to male 1/4" hole #59349 (= HANDLE_LEN + FEMALE_PIN_OFFSET)

function createKnurlTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 3;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  ctx.strokeStyle = '#303030';
  ctx.lineWidth = 1.5;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + size + 4, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

export class FeritViewer3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;

  private assemblyRoot = new THREE.Group();
  private cadRoot = new THREE.Group();
  private helperLinesGroup = new THREE.Group();
  private gridHelper: THREE.GridHelper;
  private groundPlane: THREE.Mesh;

  private explodables: ExplodablePart[] = [];
  private dynamicLights: THREE.Object3D[] = [];
  private beaconRotors: THREE.Object3D[] = [];
  private headFocusPoint = new THREE.Vector3(2, 0.5, 0);
  private couplerFocusPoint = new THREE.Vector3(0, 0.5, 0);

  private static readonly IDLE_ROTATE_DELAY_MS = 5000;
  private static readonly IDLE_ROTATE_SPEED = 0.95;

  private currentExploded = 0;
  private targetExploded = 0;
  private targetCameraPos: THREE.Vector3 | null = null;
  private targetControlsTarget: THREE.Vector3 | null = null;
  private lastCameraInteractionMs = performance.now();
  private userInteracting = false;
  private onCanvasInteract = (): void => {
    this.markCameraMoved();
  };

  private knurlTex: THREE.CanvasTexture;
  private rafId = 0;
  private resizeObserver: ResizeObserver;
  private clock = new THREE.Clock();
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Real FERIT CAD models (loaded asynchronously from /models/*.glb)
  private realHandleGeo: THREE.BufferGeometry | null = null;
  private realHandleLoaded = false;
  private realClearingHeadParts: Array<{
    name: string;
    geometry: THREE.BufferGeometry;
    role: 'head' | 'mirror' | 'light' | 'screw' | 'washer';
  }> | null = null;
  private realAlignSmallParts: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
  }> | null = null;
  private realAlignLargeParts: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
  }> | null = null;
  private realAlignSmallBodyParts: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
  }> | null = null;
  private realAlignLargeBodyParts: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
  }> | null = null;
  private realAlignRingParts: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
  }> | null = null;
  private realPelicanBaseParts: Array<{
    geometry: THREE.BufferGeometry;
    role: 'shell' | 'hardware' | 'logo' | 'seal';
  }> | null = null;
  private realPelicanLidParts: Array<{
    geometry: THREE.BufferGeometry;
    role: 'shell' | 'hardware' | 'logo' | 'seal';
  }> | null = null;
  private realPelicanLidInsertParts: Array<{
    geometry: THREE.BufferGeometry;
    role: 'plate' | 'rail' | 'screw';
  }> | null = null;

  // Open Pelican 1510 packed-in-case 3D view options
  private packedCaseMode = false;
  private activeFoamLayer = 0;
  private foamStyle: 'shadow' | 'charcoal' | 'blueprint' = 'shadow';
  private foamLayoutMode: FoamLayoutMode = 'quick-grab';
  private foamOverrides: FoamPlacementOverrides = {};
  private headOrientations: HeadOrientationOverrides = {};
  private layerHandHolds: LayerHandHoldConfig = {};
  private multiTrayGroups: Array<{
    layerIndex: number;
    group: THREE.Group;
    isMultiTray: boolean;
  }> = [];
  private caseShellVisible = true;
  private caseShellGroups: THREE.Group[] = [];
  private activeCaseCount = 1;
  private packedExplodeExtraLift = 0;

  // Imported CAD state
  private importedRawModel: THREE.Object3D | null = null;
  private importedMaterialsBackup = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private importedInfo: ImportedCadInfo | null = null;
  private cadOptions: CadViewOptions = {
    materialMode: 'aluminum',
    attachToHandle: false,
    autoRotate: false,
  };
  private lastState: KitState | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.knurlTex = createKnurlTexture();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0c0b);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 120);
    this.camera.position.set(4.5, 2.8, 5.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // Studio IBL environment for realistic aluminum, stainless mirror, and brass reflections
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Lighting rig
    const hemi = new THREE.HemisphereLight(0xf3f5f0, 0x161916, 0.55);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 8.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe4e72b, 0.75);
    rimLight.position.set(-7, 4, -5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xcbd6e2, 0.65);
    fillLight.position.set(-4, 2, 7);
    this.scene.add(fillLight);

    // Engineering floor grid + soft shadow receiver
    this.gridHelper = new THREE.GridHelper(18, 36, 0x2f342c, 0x1a1d19);
    this.gridHelper.position.y = -0.005;
    const gridMat = this.gridHelper.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.65;
    this.scene.add(this.gridHelper);

    this.groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.ShadowMaterial({ opacity: 0.36 })
    );
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.y = 0;
    this.groundPlane.receiveShadow = true;
    this.scene.add(this.groundPlane);

    this.scene.add(this.assemblyRoot);
    this.scene.add(this.cadRoot);
    this.scene.add(this.helperLinesGroup);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 0.6;
    this.controls.maxDistance = 26;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = FeritViewer3D.IDLE_ROTATE_SPEED;
    this.controls.addEventListener('start', () => {
      // Cancel automated camera tween and pause idle rotation when user manually orbits/zooms
      this.userInteracting = true;
      this.targetCameraPos = null;
      this.targetControlsTarget = null;
      this.markCameraMoved();
    });
    this.controls.addEventListener('end', () => {
      this.userInteracting = false;
      this.markCameraMoved();
    });

    const canvasEl = this.renderer.domElement;
    canvasEl.addEventListener('pointerdown', this.onCanvasInteract);
    canvasEl.addEventListener('wheel', this.onCanvasInteract, { passive: true });
    canvasEl.addEventListener('touchstart', this.onCanvasInteract, { passive: true });
    canvasEl.addEventListener('dblclick', this.onCanvasInteract);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Preload real FERIT CAD models asynchronously
    void this.preloadRealCadModels();

    this.animate();
  }

  private async preloadRealCadModels(): Promise<void> {
    const loader = new GLTFLoader();

    // 1) Load real FT-HD195BK.glb (19.5" overall, 18.0" mated pitch, 1.25" OD)
    const loadHandle = async () => {
      try {
        const gltf = await loader.loadAsync('./models/FT-HD195BK.glb');
        let foundGeo: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((child) => {
          if (!foundGeo && (child as THREE.Mesh).isMesh) {
            foundGeo = (child as THREE.Mesh).geometry.clone();
          }
        });
        if (!foundGeo) return;
        const geo = foundGeo as THREE.BufferGeometry;
        geo.computeBoundingBox();
        const bb = geo.boundingBox!;

        // Raw FT-HD195BK.step orientation:
        // X: [minX (rear female socket rim, x=0), maxX (front male spigot tip, x=19.5")]
        // Knurled grip sits near the operator's rear hand (1.5" to 6.0")
        // Male spigot extends forward from 18.0" to 19.5" to mate into next handle or Clearing Head socket!
        const cy = (bb.min.y + bb.max.y) * 0.5;
        const cz = (bb.min.z + bb.max.z) * 0.5;

        geo.translate(-bb.min.x, -cy, -cz);
        geo.scale(1 / 254, 1 / 254, 1 / 254);
        // Rotate 90deg around X so the real drilled cross-pin holes face vertical Y axis
        geo.rotateX(Math.PI / 2);
        geo.computeVertexNormals();

        this.realHandleGeo = geo;
        this.realHandleLoaded = true;
      } catch (err) {
        console.warn('Could not preload FT-HD195BK.glb:', err);
      }
    };

    // 2) Load real Clearing_Head_(Assembly).step -> FT-Clearing-Head.glb
    const loadClearingHead = async () => {
      try {
        const gltf = await loader.loadAsync('./models/FT-Clearing-Head.glb');
        const parts: NonNullable<FeritViewer3D['realClearingHeadParts']> = [];

        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const geo = mesh.geometry.clone();
            // Exact STEP Clearing Head alignment:
            // Large 1.050" handle bore (#345) runs along raw +Y at (x=0, z=0.800" = 20.32 mm)
            // 1/4" cross-pin hole (#339) runs along raw X intersecting bore at (0, -0.183" = -4.648 mm, 20.32 mm)
            // 1) Translate bore/pin-hole intersection to origin (0, 0, 0)
            geo.translate(0, 4.6482, -20.32);
            // 2) Convert mm -> 10-inch scene units
            geo.scale(1 / 254, 1 / 254, 1 / 254);
            // 3) Rotate -90deg around Z:
            //    +Y_raw (1.050" handle bore -> mirror) => +X_scene (forward along pole!)
            //    +X_raw (1/4" cross-pin hole axis)     => -Y_scene (vertical pin axis!)
            //    +Z_raw (6" mirror length + light)     => +Z_scene
            geo.rotateZ(-Math.PI / 2);
            geo.computeVertexNormals();

            const lower = (mesh.name || '').toLowerCase();
            const triCount = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
            let role: 'head' | 'mirror' | 'light' | 'screw' | 'washer' = 'head';
            if (lower.includes('stainless steel sheet') || lower.includes('9785k281')) {
              role = 'mirror';
            } else if (lower.includes('streamlight') || lower.includes('pocket')) {
              role = 'light';
            } else if (lower.includes('screw') || lower.includes('93615a370') || triCount > 6000) {
              role = 'screw';
            } else if (lower.includes('washer') || lower.includes('90940a011') || triCount === 288) {
              role = 'washer';
            } else {
              role = 'head';
            }
            parts.push({ name: mesh.name, geometry: geo, role });
          }
        });

        if (parts.length > 0) {
          this.realClearingHeadParts = parts;
        }
      } catch (err) {
        console.warn('Could not preload FT-Clearing-Head.glb:', err);
      }
    };

    // 3) Load real FERIT_Align_V2.step -> FERIT-Align-V2.glb (shares exact FT-HD195BK world frame!)
    const loadAlignV2 = async () => {
      try {
        const gltf = await loader.loadAsync('./models/FERIT-Align-V2.glb');
        const smallParts: NonNullable<FeritViewer3D['realAlignSmallParts']> = [];
        const largeParts: NonNullable<FeritViewer3D['realAlignLargeParts']> = [];
        const smallBodyParts: NonNullable<FeritViewer3D['realAlignSmallBodyParts']> = [];
        const largeBodyParts: NonNullable<FeritViewer3D['realAlignLargeBodyParts']> = [];
        const ringParts: NonNullable<FeritViewer3D['realAlignRingParts']> = [];

        // Exact FT-HD195BK normalization constants (mm): minX=-101.4222, cy=12.70, cz=-3.175
        const handleMinX = -101.4222;
        const handleCy = 12.7;
        const handleCz = -3.175;

        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const lower = (mesh.name || '').toLowerCase();
            // Skip duplicate center FT-HD195BK handle since live kit provides 1..6 real handles
            if (lower.includes('ft-hd195')) return;

            const geo = mesh.geometry.clone();
            // Classify Small End vs Large End strictly by raw X geometry center before shift
            // (avoids GLTFLoader name sanitization differences like spaces -> underscores)
            geo.computeBoundingBox();
            const rawBB = geo.boundingBox!;
            const rawCenterX = (rawBB.min.x + rawBB.max.x) * 0.5;
            const isSmallEnd = rawCenterX < 0;
            // Distinguish the two flat 6" alignment rings (272.7 mm tall) from the small Hex support ring (47.6 mm tall)
            const isSixInchRing =
              (lower.includes('6') && lower.includes('ring')) ||
              rawBB.max.y - rawBB.min.y > 200;

            geo.translate(-handleMinX, -handleCy, -handleCz);
            geo.scale(1 / 254, 1 / 254, 1 / 254);
            geo.rotateX(Math.PI / 2);
            geo.computeVertexNormals();

            // Preserve authentic CAD color with crisp industrial metallic finish
            const origMat = mesh.material as THREE.MeshStandardMaterial;
            const mat = new THREE.MeshStandardMaterial({
              color: origMat?.color ? origMat.color.clone() : new THREE.Color(0x8899aa),
              metalness: lower.includes('cover') ? 0.35 : 0.78,
              roughness: lower.includes('cover') ? 0.42 : 0.3,
            });

            if (isSmallEnd) {
              smallParts.push({ geometry: geo, material: mat });
              if (!isSixInchRing) {
                smallBodyParts.push({ geometry: geo, material: mat });
              }
            } else {
              // Shift Large End back by -HANDLE_LEN so its local origin anchors cleanly at frontX (= lastHandle.x + HANDLE_LEN)
              const largeGeo = geo.clone();
              largeGeo.translate(-HANDLE_LEN, 0, 0);
              largeParts.push({ geometry: largeGeo, material: mat });
              if (!isSixInchRing) {
                largeBodyParts.push({ geometry: largeGeo, material: mat });
              } else if (ringParts.length === 0) {
                ringParts.push({ geometry: largeGeo, material: mat });
              }
            }
          }
        });

        if (smallParts.length > 0 && largeParts.length > 0) {
          this.realAlignSmallParts = smallParts;
          this.realAlignLargeParts = largeParts;
          if (smallBodyParts.length > 0) this.realAlignSmallBodyParts = smallBodyParts;
          if (largeBodyParts.length > 0) this.realAlignLargeBodyParts = largeBodyParts;
          if (ringParts.length > 0) this.realAlignRingParts = ringParts;
        }
      } catch (err) {
        console.warn('Could not preload FERIT-Align-V2.glb:', err);
      }
    };

    // 4) Load real Pelican_1510_Protector_Case.step -> Pelican-1510.glb (70 sub-components!)
    const loadPelican1510 = async () => {
      try {
        const gltf = await loader.loadAsync('./models/Pelican-1510.glb');
        const baseParts: NonNullable<FeritViewer3D['realPelicanBaseParts']> = [];
        const lidParts: NonNullable<FeritViewer3D['realPelicanLidParts']> = [];

        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const geo = mesh.geometry.clone();
            geo.computeBoundingBox();
            const rawBB = geo.boundingBox!;
            const rawMinZIn = rawBB.min.z / 25.4;
            const rawMaxZIn = rawBB.max.z / 25.4;
            const rawSpanZIn = rawMaxZIn - rawMinZIn;
            const rawSpanYIn = (rawBB.max.y - rawBB.min.y) / 25.4;

            // Convert mm -> 10-inch scene units, center X slightly (raw X=[-10.96..11.23], center ~0.135")
            // and rotate -90deg around X so Z_raw (up) -> +Y_scene, Y_raw (hinge +Y) -> -Z_scene!
            geo.scale(1 / 254, 1 / 254, 1 / 254);
            geo.rotateX(-Math.PI / 2);
            geo.computeVertexNormals();

            const lower = (mesh.name || '').toLowerCase();
            let role: 'shell' | 'hardware' | 'logo' | 'seal' = 'shell';
            if (lower.includes('o_ring') || lower.includes('seal')) {
              role = 'seal';
            } else if (rawMinZIn >= 8.85 && rawSpanZIn < 0.25) {
              // Embossed Pelican 1510 lid nameplate & lettering
              role = 'logo';
            } else if (rawSpanZIn < 0.35 && rawSpanYIn < 0.8) {
              // Stainless hinge pins, latch pins, wheel axles
              role = 'hardware';
            }

            // Lid shell + lid embossed logo sit at raw Z >= 6.35" (above the 6.50" base lip)
            const isLid = rawMinZIn >= 6.35;
            if (isLid) {
              lidParts.push({ geometry: geo, role });
            } else {
              baseParts.push({ geometry: geo, role });
            }
          }
        });

        if (baseParts.length > 0 && lidParts.length > 0) {
          this.realPelicanBaseParts = baseParts;
          this.realPelicanLidParts = lidParts;
        }
      } catch (err) {
        console.warn('Could not preload Pelican-1510.glb:', err);
      }
    };

    // 5) Load real Pelican_1510_Protector_Case_-_lid_insert.step -> Pelican-1510-Lid-Insert.glb (25 hardware meshes)
    const loadPelicanLidInsert = async () => {
      try {
        const gltf = await loader.loadAsync('./models/Pelican-1510-Lid-Insert.glb');
        const insertParts: NonNullable<FeritViewer3D['realPelicanLidInsertParts']> = [];

        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const geo = mesh.geometry.clone();
            // Exact same mm -> 10-inch scene unit & -90deg X transform as Pelican-1510.glb!
            geo.scale(1 / 254, 1 / 254, 1 / 254);
            geo.rotateX(-Math.PI / 2);
            geo.computeVertexNormals();

            const lower = (mesh.name || '').toLowerCase();
            const role: 'plate' | 'rail' | 'screw' = lower.includes('plate')
              ? 'plate'
              : lower.includes('rail')
                ? 'rail'
                : 'screw';
            insertParts.push({ geometry: geo, role });
          }
        });

        if (insertParts.length > 0) {
          this.realPelicanLidInsertParts = insertParts;
        }
      } catch (err) {
        console.warn('Could not preload Pelican-1510-Lid-Insert.glb:', err);
      }
    };

    await Promise.all([
      loadHandle(),
      loadClearingHead(),
      loadAlignV2(),
      loadPelican1510(),
      loadPelicanLidInsert(),
    ]);

    if (this.lastState && this.lastState.line !== 'cad') {
      this.updateKit(this.lastState, true);
    }
  }

  private markCameraMoved(): void {
    this.lastCameraInteractionMs = performance.now();
    this.controls.autoRotate = false;
  }

  public isRealHandleLoaded(): boolean {
    return this.realHandleLoaded;
  }

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private createMaterials(finishId: FinishId) {
    const f = FINISHES[finishId];
    return {
      body: new THREE.MeshStandardMaterial({
        color: f.bodyColor,
        metalness: f.bodyMetalness,
        roughness: f.bodyRoughness,
      }),
      knurl: new THREE.MeshStandardMaterial({
        color: f.bodyColor,
        metalness: Math.max(0.25, f.bodyMetalness - 0.15),
        roughness: Math.min(0.85, f.bodyRoughness + 0.25),
        bumpMap: this.knurlTex,
        bumpScale: 0.015,
      }),
      collar: new THREE.MeshStandardMaterial({
        color: f.collarColor,
        metalness: f.collarMetalness,
        roughness: f.collarRoughness,
      }),
      stainless: new THREE.MeshStandardMaterial({
        color: 0xd9dfe5,
        metalness: 0.94,
        roughness: 0.16,
      }),
      mirror: new THREE.MeshStandardMaterial({
        color: 0xf6f9fc,
        metalness: 1.0,
        roughness: 0.03,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: 0xd4a948,
        metalness: 0.92,
        roughness: 0.22,
      }),
      zincChromate: new THREE.MeshStandardMaterial({
        color: 0xd9b84a,
        metalness: 0.88,
        roughness: 0.27,
      }),
      polycarbonate: new THREE.MeshPhysicalMaterial({
        color: 0xe6edf2,
        transparent: true,
        opacity: 0.52,
        roughness: 0.14,
        metalness: 0.05,
      }),
      streamlight: new THREE.MeshStandardMaterial({
        color: 0x202428,
        metalness: 0.62,
        roughness: 0.34,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x151716,
        metalness: 0.05,
        roughness: 0.88,
      }),
      tether: new THREE.MeshStandardMaterial({
        color: 0xe4e72b,
        metalness: 0.08,
        roughness: 0.78,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: 0x16181a,
        metalness: 0.75,
        roughness: 0.36,
      }),
      ledOn: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf4ffd2,
        emissiveIntensity: 3.4,
        roughness: 0.1,
      }),
      ledOff: new THREE.MeshStandardMaterial({
        color: 0x8d948c,
        metalness: 0.2,
        roughness: 0.25,
      }),
      beaconGlassOn: new THREE.MeshPhysicalMaterial({
        color: 0xe4e72b,
        emissive: 0xdce024,
        emissiveIntensity: 1.6,
        transparent: true,
        opacity: 0.85,
        roughness: 0.12,
        metalness: 0.05,
      }),
      beaconGlassOff: new THREE.MeshPhysicalMaterial({
        color: 0x9aa02a,
        transparent: true,
        opacity: 0.55,
        roughness: 0.18,
        metalness: 0.05,
      }),
      bristle: new THREE.MeshStandardMaterial({
        color: 0xc29b42,
        metalness: 0.45,
        roughness: 0.52,
      }),
    };
  }

  private enableShadows(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private registerExplodable(obj: THREE.Object3D, explodeOffset: THREE.Vector3): void {
    this.explodables.push({
      obj,
      basePos: obj.position.clone(),
      explodeOffset,
    });
  }

  /**
   * Builds a precision 18" nominal (19.5" overall) modular aluminum handle section along +X
   * Uses the real Fusion CAD geometry (FT-HD195BK.glb) once loaded, with procedural fallback.
   */
  private createHandleSection(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    if (this.realHandleGeo) {
      const cadMesh = new THREE.Mesh(this.realHandleGeo, mats.body);
      g.add(cadMesh);
      this.enableShadows(g);
      return g;
    }

    // Procedural fallback while GLB streams in
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS, TUBE_RADIUS, HANDLE_LEN - 0.12, 28),
      mats.body
    );
    barrel.rotation.z = -Math.PI / 2;
    barrel.position.x = HANDLE_LEN * 0.5;
    g.add(barrel);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS + 0.004, TUBE_RADIUS + 0.004, HANDLE_LEN * 0.35, 28),
      mats.knurl
    );
    grip.rotation.z = -Math.PI / 2;
    grip.position.x = HANDLE_LEN * 0.65;
    g.add(grip);

    const spigot = new THREE.Mesh(
      new THREE.CylinderGeometry(SPIGOT_RADIUS, SPIGOT_RADIUS, 0.18, 24),
      mats.stainless
    );
    spigot.rotation.z = -Math.PI / 2;
    spigot.position.x = -0.075;
    g.add(spigot);

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds the exact McMaster-Carr 90978A200 Wire-Retainer-End Clip for Telescoping Tubing:
   * - 1/4" (0.250") dia shaft, 1-3/8" (1.375") usable length, 1-9/16" (1.563") overall length
   * - Rectangular flat head block + twin-leg round 1-3/8" spring wire bail wrapping around the 1.25" tube
   * - Flared U-shaped finger pull ear snapping over the pin tip
   * - Zinc-Yellow-Chromate-Plated Carbon Steel finish
   */
  private createRetainingPin(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();
    const pinMat = mats.zincChromate;

    // 0.250" dia x 1.563" overall cylindrical pin shaft (vertical along Y through cross-hole)
    const shaftLen = 0.1563;
    const shaftRadius = 0.0125;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 18),
      pinMat
    );
    g.add(shaft);

    // Chamfered pin tip at bottom (-Y)
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftRadius, shaftRadius * 0.72, 0.008, 18),
      pinMat
    );
    tip.position.y = -shaftLen * 0.5 - 0.004;
    g.add(tip);

    // Rectangular flat head block at top (+Y)
    const headY = shaftLen * 0.5 + 0.008;
    const headBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.024, 0.044),
      pinMat
    );
    headBlock.position.set(0, headY, 0);
    g.add(headBlock);

    // Round spring-wire retainer loop (twin legs wrapping around the 1.25" OD handle + flared pull tab)
    // Curves out toward +Z (around outside of cylinder in YZ plane) from head (+Y) down to shaft tip (-Y)
    const bailRadius = 0.077; // Sized for 1-3/8" pipe OD clearance over 1-1/4" tube
    const wireHalfSpread = 0.0165;
    const curvePts = [
      // Left leg hinged from flat head block
      new THREE.Vector3(0.006, headY - 0.006, -wireHalfSpread),
      new THREE.Vector3(0.008, headY - 0.012, -0.048),
      new THREE.Vector3(0.008, 0.045, -bailRadius),
      new THREE.Vector3(0.008, 0.0, -bailRadius * 1.06),
      new THREE.Vector3(0.008, -0.052, -bailRadius * 0.94),
      new THREE.Vector3(0.006, -0.084, -0.042),
      // Snaps across bottom tip of shaft and flares into finger pull ear
      new THREE.Vector3(0.005, -0.088, -0.012),
      new THREE.Vector3(0.005, -0.106, 0.012),
      new THREE.Vector3(0.005, -0.118, 0.026),
      // Top of flared U-tab crosses over shaft tip to right leg
      new THREE.Vector3(-0.014, -0.118, 0.026),
      new THREE.Vector3(-0.014, -0.106, 0.012),
      new THREE.Vector3(-0.014, -0.088, -0.012),
      // Right leg wraps symmetrically back around tube to flat head block
      new THREE.Vector3(-0.014, -0.084, -0.042),
      new THREE.Vector3(-0.014, -0.052, -bailRadius * 0.94),
      new THREE.Vector3(-0.014, 0.0, -bailRadius * 1.06),
      new THREE.Vector3(-0.014, 0.045, -bailRadius),
      new THREE.Vector3(-0.014, headY - 0.012, -0.048),
      new THREE.Vector3(-0.012, headY - 0.006, -wireHalfSpread),
    ];

    const wireCurve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.35);
    const wireMesh = new THREE.Mesh(
      new THREE.TubeGeometry(wireCurve, 72, 0.0044, 10, false),
      pinMat
    );
    g.add(wireMesh);

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds the End Cap & Wrist Tether Kit at rear of pole (x = 0, extending toward -X)
   */
  private createEndCap(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS, TUBE_RADIUS * 0.92, 0.22, 28),
      mats.darkMetal
    );
    cap.rotation.z = -Math.PI / 2;
    cap.position.x = -0.11;
    g.add(cap);

    // Male mating spigot that slips into Handle 0's rear female socket
    const endSpigot = new THREE.Mesh(
      new THREE.CylinderGeometry(SPIGOT_RADIUS * 0.98, SPIGOT_RADIUS * 0.98, 0.14, 24),
      mats.stainless
    );
    endSpigot.rotation.z = -Math.PI / 2;
    endSpigot.position.x = 0.07;
    g.add(endSpigot);

    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(TUBE_RADIUS + 0.002, 0.007, 10, 28),
      mats.collar
    );
    accentRing.rotation.y = Math.PI / 2;
    accentRing.position.x = -0.005;
    g.add(accentRing);

    // Lanyard eyelet
    const eyelet = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.009, 10, 18),
      mats.stainless
    );
    eyelet.position.x = -0.24;
    g.add(eyelet);

    // Braided wrist tether loop
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0, 0),
      new THREE.Vector3(-0.48, -0.09, 0.06),
      new THREE.Vector3(-0.76, -0.14, 0.09),
      new THREE.Vector3(-0.88, -0.06, 0.0),
      new THREE.Vector3(-0.74, 0.04, -0.08),
      new THREE.Vector3(-0.46, 0.02, -0.05),
      new THREE.Vector3(-0.26, 0, 0),
    ]);
    const tetherMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.014, 8, true),
      mats.tether
    );
    g.add(tetherMesh);

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds the FERIT RECON Illuminated Mirror Assembly
   * Uses the real Fusion CAD Clearing_Head_(Assembly).step once loaded, with procedural fallback.
   */
  private createReconMirrorHead(
    mats: ReturnType<FeritViewer3D['createMaterials']>,
    lightOn: boolean
  ): THREE.Group {
    const g = new THREE.Group();

    if (this.realClearingHeadParts) {
      const pivot = new THREE.Group();
      g.add(pivot);

      for (const part of this.realClearingHeadParts) {
        let mat: THREE.Material = mats.body;
        if (part.role === 'mirror') mat = mats.mirror;
        else if (part.role === 'light') mat = mats.streamlight;
        else if (part.role === 'screw') mat = mats.stainless;
        else if (part.role === 'washer') mat = mats.polycarbonate;
        else mat = mats.body;

        const mesh = new THREE.Mesh(part.geometry, mat);
        pivot.add(mesh);
      }

      // Integrated Streamlight Pocket Mate LED emitter lens & volumetric beam
      // Exact circular 13mm bezel face center from FT-Clearing-Head.glb mesh 8:
      // raw (-5.08, -3.89, 62.00 mm) -> scene (0.0030, 0.0200, 0.1641), aiming straight along +Y out the end of the flashlight!
      const lensPos = new THREE.Vector3(0.003, 0.0205, 0.1641);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.006, 22),
        lightOn ? mats.ledOn : mats.ledOff
      );
      lens.position.copy(lensPos);
      pivot.add(lens);

      if (lightOn) {
        const beamLen = 1.18;
        // Flared hollow beam starting flush at the 13mm circular bezel (bottom r=0.023) expanding outward along +Y
        const beamGeo = new THREE.CylinderGeometry(0.32, 0.023, beamLen, 24, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xf4ffd0,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(lensPos.x, lensPos.y + beamLen * 0.5, lensPos.z);
        pivot.add(beam);

        const spot = new THREE.PointLight(0xf6ffd6, 1.9, 3.8);
        spot.position.set(lensPos.x, lensPos.y + 0.16, lensPos.z);
        pivot.add(spot);
        this.dynamicLights.push(beam, spot);
      }

      this.enableShadows(g);
      return g;
    }

    // Procedural fallback while GLB streams in
    const shank = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS * 0.76, TUBE_RADIUS * 0.76, 0.24, 24),
      mats.stainless
    );
    shank.rotation.z = -Math.PI / 2;
    shank.position.x = 0.02;
    g.add(shank);

    // Machined adapter housing
    const adapter = new THREE.Mesh(
      new THREE.CylinderGeometry(COLLAR_RADIUS * 0.92, COLLAR_RADIUS * 0.92, 0.22, 24),
      mats.body
    );
    adapter.rotation.z = -Math.PI / 2;
    adapter.position.x = 0.22;
    g.add(adapter);

    // Clevis fork yoke ears
    for (const zOff of [-0.045, 0.045]) {
      const ear = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.11, 0.024),
        mats.darkMetal
      );
      ear.position.set(0.38, 0, zOff);
      g.add(ear);
    }

    // Knurled thumb tension knob on clevis pivot
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.045, 20),
      mats.collar
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.42, 0, 0.09);
    g.add(knob);

    // Fixed mirror + LED sub-assembly (procedural fallback)
    const pivot = new THREE.Group();
    pivot.position.set(0.42, 0, 0);
    pivot.rotation.z = THREE.MathUtils.degToRad(38);
    g.add(pivot);

    // Pivot arm
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.055),
      mats.stainless
    );
    arm.position.set(0.11, 0, 0);
    pivot.add(arm);

    // Ruggedized mirror backing shell (approx 6" x 4" oval-beveled inspection head)
    const mirrorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.048, 0.42),
      mats.darkMetal
    );
    mirrorFrame.position.set(0.46, 0, 0);
    pivot.add(mirrorFrame);

    // High-vis protective perimeter bezel
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.585, 0.026, 0.445),
      mats.collar
    );
    bezel.position.set(0.46, -0.008, 0);
    pivot.add(bezel);

    // Polished stainless steel inspection mirror surface (top face)
    const mirrorFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.51, 0.012, 0.37),
      mats.mirror
    );
    mirrorFace.position.set(0.46, 0.026, 0);
    pivot.add(mirrorFace);

    // Integrated rechargeable LED flashlight mounted alongside yoke
    const ledClamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.09),
      mats.darkMetal
    );
    ledClamp.position.set(0.16, 0.11, 0);
    pivot.add(ledClamp);

    const ledBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.052, 0.34, 24),
      mats.body
    );
    ledBody.rotation.z = -Math.PI / 2;
    ledBody.position.set(0.28, 0.19, 0);
    pivot.add(ledBody);

    // Cooling fins on flashlight bezel
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.069, 0.069, 0.016, 24),
        mats.collar
      );
      fin.rotation.z = -Math.PI / 2;
      fin.position.set(0.39 + i * 0.028, 0.19, 0);
      pivot.add(fin);
    }

    // LED optical lens
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.015, 24),
      lightOn ? mats.ledOn : mats.ledOff
    );
    lens.rotation.z = -Math.PI / 2;
    lens.position.set(0.455, 0.19, 0);
    pivot.add(lens);

    if (lightOn) {
      // Soft volumetric light beam cone
      const beamGeo = new THREE.ConeGeometry(0.42, 1.55, 24, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xf4ffd0,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(1.23, 0.19, 0);
      pivot.add(beam);

      const spot = new THREE.PointLight(0xf6ffd6, 1.8, 3.8);
      spot.position.set(0.62, 0.19, 0);
      pivot.add(spot);
      this.dynamicLights.push(beam, spot);
    }

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds PYRO Mortar Bore Cleaning Brush
   */
  private createPyroBrushHead(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    const shank = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS * 0.76, TUBE_RADIUS * 0.76, 0.24, 20),
      mats.stainless
    );
    shank.rotation.z = -Math.PI / 2;
    shank.position.x = 0.02;
    g.add(shank);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(COLLAR_RADIUS * 0.95, COLLAR_RADIUS * 0.95, 0.18, 24),
      mats.collar
    );
    hub.rotation.z = -Math.PI / 2;
    hub.position.x = 0.18;
    g.add(hub);

    // Central stainless brush core
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.78, 16),
      mats.stainless
    );
    core.rotation.z = -Math.PI / 2;
    core.position.x = 0.62;
    g.add(core);

    // Helical bristle tufts (dense industrial look)
    const bristleGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.36, 6);
    const rings = 9;
    const perRing = 12;
    for (let r = 0; r < rings; r++) {
      const rx = 0.3 + r * 0.078;
      const twist = r * 0.28;
      for (let k = 0; k < perRing; k++) {
        const angle = (k / perRing) * Math.PI * 2 + twist;
        const bristle = new THREE.Mesh(bristleGeo, mats.bristle);
        bristle.position.set(rx, Math.cos(angle) * 0.11, Math.sin(angle) * 0.11);
        bristle.rotation.x = angle;
        g.add(bristle);
      }
    }

    // Soft non-marring protective nose tip
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 18, 18),
      mats.rubber
    );
    tip.position.x = 1.03;
    g.add(tip);

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds PYRO Non-Sparking Solid Brass Mortar Tamper
   */
  private createPyroTamperHead(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    const shank = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS * 0.76, TUBE_RADIUS * 0.76, 0.24, 20),
      mats.stainless
    );
    shank.rotation.z = -Math.PI / 2;
    shank.position.x = 0.02;
    g.add(shank);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 0.2, 28),
      mats.brass
    );
    neck.rotation.z = -Math.PI / 2;
    neck.position.x = 0.22;
    g.add(neck);

    // Weighted solid C360 brass tamper cylinder
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.34, 36),
      mats.brass
    );
    body.rotation.z = -Math.PI / 2;
    body.position.x = 0.49;
    g.add(body);

    // Beveled striking face cap
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.22, 0.045, 36),
      mats.brass
    );
    face.rotation.z = -Math.PI / 2;
    face.position.x = 0.68;
    g.add(face);

    // Relief machined groove band
    const groove = new THREE.Mesh(
      new THREE.TorusGeometry(0.221, 0.011, 10, 36),
      mats.darkMetal
    );
    groove.rotation.y = Math.PI / 2;
    groove.position.x = 0.48;
    g.add(groove);

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds real PYRO ALIGN V2 Large End (from FERIT_Align_V2.step) or procedural fallback
   */
  private createPyroAlignHead(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    if (this.realAlignLargeParts) {
      for (const p of this.realAlignLargeParts) {
        g.add(new THREE.Mesh(p.geometry, p.material));
      }
      this.enableShadows(g);
      return g;
    }

    const shank = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS * 0.76, TUBE_RADIUS * 0.76, 0.24, 20),
      mats.stainless
    );
    shank.rotation.z = -Math.PI / 2;
    shank.position.x = 0.02;
    g.add(shank);

    const hub = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.16, 0.18),
      mats.darkMetal
    );
    hub.position.x = 0.2;
    g.add(hub);

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.075, 1.35),
      mats.stainless
    );
    bar.position.x = 0.34;
    g.add(bar);

    for (const zPos of [-0.58, -0.22, 0.22, 0.58]) {
      const stop = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.11, 0.07),
        mats.collar
      );
      stop.position.set(0.41, 0, zPos);
      g.add(stop);
    }

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds real PYRO ALIGN V2 Small End (mates into Handle 0's rear female socket)
   */
  private createPyroAlignSmallEnd(): THREE.Group | null {
    if (!this.realAlignSmallParts) return null;
    const g = new THREE.Group();
    for (const p of this.realAlignSmallParts) {
      g.add(new THREE.Mesh(p.geometry, p.material));
    }
    this.enableShadows(g);
    return g;
  }

  /**
   * Detached PYRO ALIGN V2 Large End body (6" ring removed for contoured foam packing)
   */
  private createPyroAlignLargeBody(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    if (this.realAlignLargeBodyParts) {
      const g = new THREE.Group();
      for (const p of this.realAlignLargeBodyParts) {
        g.add(new THREE.Mesh(p.geometry, p.material));
      }
      this.enableShadows(g);
      return g;
    }
    return this.createPyroAlignHead(mats);
  }

  /**
   * Detached PYRO ALIGN V2 Small End body (6" ring removed for contoured foam packing)
   */
  private createPyroAlignSmallBody(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    if (this.realAlignSmallBodyParts) {
      const g = new THREE.Group();
      for (const p of this.realAlignSmallBodyParts) {
        g.add(new THREE.Mesh(p.geometry, p.material));
      }
      this.enableShadows(g);
      return g;
    }
    return this.createPyroAlignSmallEnd() ?? this.createEndCap(mats);
  }

  /**
   * Single detached 6" PYRO ALIGN V2 Ring (8.73" x 10.74" x 0.1875" plate, rotated 90° CW for foam stacking)
   */
  private createPyroAlignSingleRing(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();
    if (this.realAlignRingParts) {
      for (const p of this.realAlignRingParts) {
        g.add(new THREE.Mesh(p.geometry, p.material));
      }
      g.rotation.y = -Math.PI / 2; // 90° CW matching exact alignRing foam pocket & center island!
      this.enableShadows(g);
      return g;
    }
    // Procedural fallback ring if GLB is still loading
    const outer = new THREE.Shape();
    outer.absarc(0, 0, 0.436, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.35, 0, Math.PI * 2, true);
    outer.holes.push(hole);
    const ringGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.01875, bevelEnabled: false });
    ringGeo.rotateX(-Math.PI / 2);
    g.add(new THREE.Mesh(ringGeo, mats.stainless));
    this.enableShadows(g);
    return g;
  }

  /**
   * Builds a Pelican 1510 Protector Carry-On Case (uses real Pelican_1510_Protector_Case.step GLB once loaded!)
   */
  private createPelican1510Case(mats: ReturnType<FeritViewer3D['createMaterials']>): THREE.Group {
    const g = new THREE.Group();

    if (this.realPelicanBaseParts && this.realPelicanLidParts) {
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0x17191b,
        metalness: 0.08,
        roughness: 0.65,
      });
      const logoMat = new THREE.MeshStandardMaterial({
        color: 0x565c62,
        metalness: 0.22,
        roughness: 0.42,
      });
      const sealMat = new THREE.MeshStandardMaterial({
        color: 0x0b0c0d,
        metalness: 0.02,
        roughness: 0.92,
      });

      const pickMat = (role: 'shell' | 'hardware' | 'logo' | 'seal') =>
        role === 'hardware'
          ? mats.stainless
          : role === 'logo'
            ? logoMat
            : role === 'seal'
              ? sealMat
              : shellMat;

      for (const p of this.realPelicanBaseParts) {
        g.add(new THREE.Mesh(p.geometry, pickMat(p.role)));
      }
      for (const p of this.realPelicanLidParts) {
        g.add(new THREE.Mesh(p.geometry, pickMat(p.role)));
      }
      this.enableShadows(g);
      return g;
    }

    const L = 2.2; // 22.00"
    const D = 1.381; // 13.81"
    const baseH = 0.65; // ~6.5" base shell
    const lidH = 0.25; // ~2.5" lid shell (total 9.00")

    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x181a1c,
      metalness: 0.08,
      roughness: 0.68,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1e2124,
      metalness: 0.1,
      roughness: 0.62,
    });
    const latchMat = new THREE.MeshStandardMaterial({
      color: 0x111314,
      metalness: 0.12,
      roughness: 0.55,
    });

    // Main lower shell
    const base = new THREE.Mesh(new THREE.BoxGeometry(L, baseH, D), shellMat);
    base.position.y = baseH * 0.5 + 0.025;
    g.add(base);

    // Molded perimeter lip flange where lid meets base
    const lip = new THREE.Mesh(new THREE.BoxGeometry(L + 0.045, 0.055, D + 0.045), ribMat);
    lip.position.y = baseH + 0.025;
    g.add(lip);

    // Upper hinged lid
    const lid = new THREE.Mesh(new THREE.BoxGeometry(L - 0.02, lidH, D - 0.02), shellMat);
    lid.position.y = baseH + 0.025 + lidH * 0.5;
    g.add(lid);

    // Iconic Pelican 1510 top structural ribs (6 parallel molded ridges across the lid)
    for (let i = 0; i < 6; i++) {
      const rx = -L * 0.36 + (i / 5) * (L * 0.72);
      const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.032, D - 0.14), ribMat);
      topRib.position.set(rx, baseH + 0.025 + lidH + 0.014, 0);
      g.add(topRib);

      // Matching front & rear vertical reinforcement ribs
      for (const sideZ of [-1, 1]) {
        const wallRib = new THREE.Mesh(new THREE.BoxGeometry(0.06, baseH - 0.08, 0.032), ribMat);
        wallRib.position.set(rx, baseH * 0.5 + 0.025, sideZ * (D * 0.5 + 0.012));
        g.add(wallRib);
      }
    }

    // Center Pelican / FERIT recessed nameplate badge on lid
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.22), latchMat);
    badge.position.set(0, baseH + 0.025 + lidH + 0.022, 0);
    g.add(badge);

    const badgeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.028), mats.collar);
    badgeStripe.position.set(0, baseH + 0.025 + lidH + 0.032, 0.065);
    g.add(badgeStripe);

    // Twin iconic Pelican Double-Throw front latches (+Z face) + stainless padlock protectors
    for (const lx of [-0.62, 0.62]) {
      const latchUpper = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.065), latchMat);
      latchUpper.position.set(lx, baseH + 0.06, D * 0.5 + 0.035);
      g.add(latchUpper);

      const latchLower = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.18, 0.055), ribMat);
      latchLower.position.set(lx, baseH - 0.09, D * 0.5 + 0.032);
      g.add(latchLower);

      // Stainless padlock protector loop beside each latch
      const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.045), mats.stainless);
      padlock.position.set(lx + (lx < 0 ? 0.16 : -0.16), baseH + 0.025, D * 0.5 + 0.032);
      g.add(padlock);
    }

    // Front folding carry handle (+Z center)
    const handleGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 16), mats.rubber);
    handleGrip.rotation.z = Math.PI / 2;
    handleGrip.position.set(0, baseH * 0.58, D * 0.5 + 0.09);
    g.add(handleGrip);

    for (const hx of [-0.21, 0.21]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.065, 0.1), latchMat);
      arm.position.set(hx, baseH * 0.58, D * 0.5 + 0.045);
      g.add(arm);
    }

    // Automatic Pressure Equalization Purge Valve (+Z face next to handle)
    const purgeValve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 18), latchMat);
    purgeValve.rotation.x = Math.PI / 2;
    purgeValve.position.set(-0.34, baseH * 0.55, D * 0.5 + 0.018);
    g.add(purgeValve);

    // Side end carry handle (+X end)
    const sideGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.4, 16), mats.rubber);
    sideGrip.rotation.x = Math.PI / 2;
    sideGrip.position.set(L * 0.5 + 0.085, baseH * 0.58, 0);
    g.add(sideGrip);

    for (const sz of [-0.19, 0.19]) {
      const sArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.045), latchMat);
      sArm.position.set(L * 0.5 + 0.04, baseH * 0.58, sz);
      g.add(sArm);
    }

    // Retractable telescoping trolley pull handle (-X wheel end, partially extended ~0.25" for clear silhouette)
    for (const tz of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 12), mats.stainless);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(-L * 0.5 - 0.1, baseH * 0.62, tz);
      g.add(rail);
    }
    const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 16), mats.rubber);
    pullBar.rotation.x = Math.PI / 2;
    pullBar.position.set(-L * 0.5 - 0.22, baseH * 0.62, 0);
    g.add(pullBar);

    // Twin corner rolling wheels (-X bottom corners) + molded bumper feet (+X bottom corners)
    for (const wz of [-D * 0.42, D * 0.42]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 20), mats.rubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-L * 0.44, 0.085, wz);
      g.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.062, 14), mats.stainless);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(-L * 0.44, 0.085, wz);
      g.add(hub);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.12), latchMat);
      foot.position.set(L * 0.42, 0.02, wz);
      g.add(foot);
    }

    this.enableShadows(g);
    return g;
  }

  /**
   * Builds SIGNAL Tripod Base & Vertical Mast System
   */
  private buildSignalAssembly(state: KitState, mats: ReturnType<FeritViewer3D['createMaterials']>): void {
    const legAngleDeg =
      state.tripodStance === 'narrow' ? 22 : state.tripodStance === 'wide' ? 46 : 34;
    const legAngle = THREE.MathUtils.degToRad(legAngleDeg);
    const legLength = 2.25;
    const hubY = Math.cos(legAngle) * legLength;

    // Tripod Base Group (grounded at y = 0)
    const tripodGroup = new THREE.Group();

    // Central CNC receiver hub
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.26, 28),
      mats.darkMetal
    );
    hub.position.y = hubY;
    tripodGroup.add(hub);

    const hubCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.2, 24),
      mats.collar
    );
    hubCollar.position.y = hubY + 0.22;
    tripodGroup.add(hubCollar);

    // Sliding center spreader collar
    const spreaderY = hubY * 0.42;
    const spreaderHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24),
      mats.collar
    );
    spreaderHub.position.y = spreaderY;
    tripodGroup.add(spreaderHub);

    // Central lower guide column
    const centerStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, hubY - spreaderY + 0.1, 20),
      mats.stainless
    );
    centerStem.position.y = (hubY + spreaderY) * 0.5;
    tripodGroup.add(centerStem);

    // 3 Machined tripod legs + struts + rubber feet
    for (let i = 0; i < 3; i++) {
      const yaw = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const dx = Math.cos(yaw);
      const dz = Math.sin(yaw);

      const topPt = new THREE.Vector3(dx * 0.14, hubY - 0.04, dz * 0.14);
      const footRadius = 0.14 + Math.sin(legAngle) * legLength;
      const botPt = new THREE.Vector3(dx * footRadius, 0.03, dz * footRadius);

      const legVec = new THREE.Vector3().subVectors(botPt, topPt);
      const legLenActual = legVec.length();

      const legMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.038, legLenActual, 20),
        mats.body
      );
      legMesh.position.copy(topPt).addScaledVector(legVec, 0.5);
      legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), legVec.clone().normalize());
      tripodGroup.add(legMesh);

      // Rubber field foot pad
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.072, 0.06, 18),
        mats.rubber
      );
      foot.position.copy(botPt);
      tripodGroup.add(foot);

      // Spreader strut connecting center sliding hub to mid-leg
      const midPt = new THREE.Vector3().lerpVectors(topPt, botPt, 0.55);
      const startStrut = new THREE.Vector3(dx * 0.09, spreaderY, dz * 0.09);
      const strutVec = new THREE.Vector3().subVectors(midPt, startStrut);
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, strutVec.length(), 12),
        mats.stainless
      );
      strut.position.copy(startStrut).addScaledVector(strutVec, 0.5);
      strut.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        strutVec.clone().normalize()
      );
      tripodGroup.add(strut);
    }

    this.enableShadows(tripodGroup);
    this.assemblyRoot.add(tripodGroup);
    this.registerExplodable(tripodGroup, new THREE.Vector3(0, -0.3, 0));

    // Base retaining pin
    const basePin = this.createRetainingPin(mats);
    basePin.rotation.z = Math.PI / 2;
    basePin.position.set(0, hubY + 0.22, 0);
    this.assemblyRoot.add(basePin);
    this.registerExplodable(basePin, new THREE.Vector3(0.55, 0.05, 0));

    // Vertical stackable 18" mast sections
    let curY = hubY + 0.26;
    for (let i = 0; i < state.handleCount; i++) {
      const mast = this.createHandleSection(mats);
      // Rotate horizontal handle (+X) to vertical (+Y)
      mast.rotation.z = Math.PI / 2;
      mast.position.set(0, curY, 0);
      this.assemblyRoot.add(mast);
      this.registerExplodable(mast, new THREE.Vector3(0, (i + 1) * 0.42, 0));

      const pin = this.createRetainingPin(mats);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(0, curY + MALE_PIN_OFFSET, 0);
      this.assemblyRoot.add(pin);
      this.registerExplodable(pin, new THREE.Vector3(0.48, (i + 1) * 0.42, 0));

      if (i === 0) {
        this.couplerFocusPoint.set(0, curY + MALE_PIN_OFFSET, 0);
      }
      curY += HANDLE_LEN;
    }

    // Swappable SIGNAL Top Mount
    const mountGroup = new THREE.Group();
    mountGroup.position.set(0, curY, 0);

    const mountShank = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS * 0.76, TUBE_RADIUS * 0.76, 0.22, 20),
      mats.stainless
    );
    mountShank.position.y = -0.02;
    mountGroup.add(mountShank);

    if (state.signalMount === 'beacon') {
      const basePlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.16, 0.12, 28),
        mats.darkMetal
      );
      basePlate.position.y = 0.14;
      mountGroup.add(basePlate);

      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.165, 0.34, 28),
        state.lightOn ? mats.beaconGlassOn : mats.beaconGlassOff
      );
      dome.position.y = 0.36;
      mountGroup.add(dome);

      const domeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        state.lightOn ? mats.beaconGlassOn : mats.beaconGlassOff
      );
      domeCap.position.y = 0.53;
      mountGroup.add(domeCap);

      // Internal spinning beacon reflector
      const rotor = new THREE.Group();
      rotor.position.y = 0.36;
      const reflector = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.22, 0.06),
        mats.mirror
      );
      rotor.add(reflector);
      mountGroup.add(rotor);
      this.beaconRotors.push(rotor);

      if (state.lightOn) {
        const pt = new THREE.PointLight(0xe4e72b, 3.2, 6);
        pt.position.y = 0.42;
        mountGroup.add(pt);
        this.dynamicLights.push(pt);
      }
    } else if (state.signalMount === 'flood') {
      const crossbar = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.09, 0.09),
        mats.body
      );
      crossbar.position.y = 0.16;
      mountGroup.add(crossbar);

      for (const side of [-0.46, 0.46]) {
        const housing = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.24, 0.16),
          mats.darkMetal
        );
        housing.position.set(side, 0.36, 0);
        mountGroup.add(housing);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.26, 0.03),
          mats.collar
        );
        trim.position.set(side, 0.36, 0.075);
        mountGroup.add(trim);

        const ledFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.28, 0.18),
          state.lightOn ? mats.ledOn : mats.ledOff
        );
        ledFace.position.set(side, 0.36, 0.093);
        mountGroup.add(ledFace);

        if (state.lightOn) {
          const beam = new THREE.Mesh(
            new THREE.ConeGeometry(0.65, 1.85, 24, 1, true),
            new THREE.MeshBasicMaterial({
              color: 0xf6ffd6,
              transparent: true,
              opacity: 0.12,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            })
          );
          beam.rotation.x = -Math.PI / 2;
          beam.position.set(side, 0.36, 1.02);
          mountGroup.add(beam);
          this.dynamicLights.push(beam);
        }
      }
      if (state.lightOn) {
        const floodLight = new THREE.PointLight(0xffffff, 2.5, 7);
        floodLight.position.set(0, 0.36, 0.75);
        mountGroup.add(floodLight);
        this.dynamicLights.push(floodLight);
      }
    } else {
      // Sensor / Camera Plate
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.065, 0.42),
        mats.darkMetal
      );
      deck.position.y = 0.12;
      mountGroup.add(deck);

      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.05, 0.34),
        mats.collar
      );
      clamp.position.y = 0.18;
      mountGroup.add(clamp);

      const stud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.08, 16),
        mats.stainless
      );
      stud.position.y = 0.24;
      mountGroup.add(stud);
    }

    this.enableShadows(mountGroup);
    this.assemblyRoot.add(mountGroup);
    this.registerExplodable(mountGroup, new THREE.Vector3(0, (state.handleCount + 1) * 0.45, 0));

    this.headFocusPoint.set(0, curY + 0.32, 0);

    // Axis leader line for exploded view
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, hubY, 0),
      new THREE.Vector3(0, curY + 1.8, 0),
    ]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xe4e72b,
      dashSize: 0.12,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.45,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    line.computeLineDistances();
    this.helperLinesGroup.add(line);
  }

  /**
   * Builds Horizontal Modular Pole Assemblies (RECON & PYRO)
   */
  private buildPoleAssembly(
    state: KitState,
    mats: ReturnType<FeritViewer3D['createMaterials']>,
    handleCount: number,
    zOffset: number,
    headType: 'recon' | 'brush' | 'tamper' | 'mirror' | 'align',
    isPrimary: boolean
  ): void {
    const poleY = 0.65;
    const totalLen = handleCount * HANDLE_LEN;
    const startX = -totalLen * 0.5;

    // Rear end: on PYRO ALIGN with real CAD, mount the real Align Small End + 6" ring into Handle 0's female socket!
    // Otherwise mount the End Cap & Wrist Tether Kit.
    const alignSmallEnd = headType === 'align' ? this.createPyroAlignSmallEnd() : null;
    if (alignSmallEnd) {
      alignSmallEnd.position.set(startX, poleY, zOffset);
      this.assemblyRoot.add(alignSmallEnd);
      this.registerExplodable(alignSmallEnd, new THREE.Vector3(-0.75, 0, 0));
    } else {
      const endCap = this.createEndCap(mats);
      endCap.position.set(startX, poleY, zOffset);
      this.assemblyRoot.add(endCap);
      this.registerExplodable(endCap, new THREE.Vector3(-0.72, 0, 0));
    }

    // End-cap McMaster 90978A200 wire-retainer clip aligned to Handle 0's exact rear 1/4" hole (#59351 at +1.300")
    const endCapPin = this.createRetainingPin(mats);
    endCapPin.position.set(startX + FEMALE_PIN_OFFSET, poleY, zOffset);
    this.assemblyRoot.add(endCapPin);
    this.registerExplodable(endCapPin, new THREE.Vector3(-0.72, 0.42, 0));

    // Modular 17.87" mated pitch FT-HD195BK handles + McMaster 90978A200 clips aligned to exact 1/4" STEP holes
    for (let i = 0; i < handleCount; i++) {
      const segX = startX + i * HANDLE_LEN;
      const offsetCenter = i - (handleCount - 1) * 0.5;

      const handle = this.createHandleSection(mats);
      handle.position.set(segX, poleY, zOffset);
      this.assemblyRoot.add(handle);
      this.registerExplodable(handle, new THREE.Vector3(offsetCenter * 0.48, 0, 0));

      // Exact concentric hole location: Handle[i] male 1/4" hole (+19.170") == Handle[i+1] female 1/4" hole (+1.300")
      const pinX = segX + MALE_PIN_OFFSET;
      const pin = this.createRetainingPin(mats);
      const isHeadJoint = i === handleCount - 1;
      pin.position.set(pinX, poleY, zOffset);
      this.assemblyRoot.add(pin);
      const pinExplodeX = isHeadJoint
        ? (handleCount * 0.5) * 0.48 + 0.45
        : (offsetCenter + 0.5) * 0.48;
      this.registerExplodable(pin, new THREE.Vector3(pinExplodeX, isHeadJoint ? 0.48 : 0.44, 0));

      if (isPrimary && i === Math.floor((handleCount - 1) * 0.5)) {
        this.couplerFocusPoint.set(pinX, poleY, zOffset);
      }
    }

    // Working head at front end:
    // Real Clearing Head has origin directly at its bore/pin-hole intersection -> place at last handle's exact male pin hole!
    const lastPinX = startX + (handleCount - 1) * HANDLE_LEN + MALE_PIN_OFFSET;
    const frontX = startX + totalLen;
    const usesRealClearingHead =
      (headType === 'recon' || headType === 'mirror') && Boolean(this.realClearingHeadParts);

    let head: THREE.Group;
    if (headType === 'recon' || headType === 'mirror') {
      head = this.createReconMirrorHead(mats, state.lightOn);
    } else if (headType === 'brush') {
      head = this.createPyroBrushHead(mats);
    } else if (headType === 'tamper') {
      head = this.createPyroTamperHead(mats);
    } else {
      head = this.createPyroAlignHead(mats);
    }

    head.position.set(usesRealClearingHead ? lastPinX : frontX, poleY, zOffset);
    this.assemblyRoot.add(head);
    const headExplodeX = (handleCount * 0.5) * 0.48 + 0.45;
    this.registerExplodable(head, new THREE.Vector3(headExplodeX, 0, 0));

    if (isPrimary) {
      this.headFocusPoint.set(lastPinX + 0.15, poleY + 0.14, zOffset + 0.18);
    }

    // Center axis dashed helper line (visible when exploded)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(startX - 1.2, poleY, zOffset),
      new THREE.Vector3(frontX + headExplodeX + 0.8, poleY, zOffset),
    ]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xe4e72b,
      dashSize: 0.12,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.45,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    line.computeLineDistances();
    this.helperLinesGroup.add(line);
  }

  public updateKit(state: KitState, reframe = false): void {
    this.lastState = { ...state };
    this.targetExploded = state.exploded;

    if (state.line === 'cad') {
      this.assemblyRoot.visible = false;
      this.helperLinesGroup.visible = false;
      this.cadRoot.visible = true;
      this.rebuildCadStage();
      if (reframe) {
        this.frameObject(this.cadRoot, 1.55);
      }
      return;
    }

    this.cadRoot.visible = false;
    this.assemblyRoot.visible = true;

    this.clearGroup(this.assemblyRoot);
    this.clearGroup(this.helperLinesGroup);
    this.explodables = [];
    this.dynamicLights = [];
    this.beaconRotors = [];
    this.multiTrayGroups = [];
    this.caseShellGroups = [];
    this.activeCaseCount = 1;
    this.packedExplodeExtraLift = 0;

    const mats = this.createMaterials(state.finish);

    // If user toggled 3D Open-Case Packed View while Pelican 1510 is selected, render open case(s) + shadow foam + packed parts!
    if (this.packedCaseMode && state.includeHardCase) {
      const plan = computePelican1510Pack(
        state,
        this.foamLayoutMode,
        this.foamOverrides,
        this.headOrientations,
        this.layerHandHolds
      );
      this.activeCaseCount = plan.cases.length;
      const dualOffset = plan.cases.length > 1 ? 1.24 : 0;
      for (const c of plan.cases) {
        if (c.layers.length === 0) continue;
        const safeLayerIdx = Math.min(this.activeFoamLayer, Math.max(0, c.layers.length - 1));
        const offsetX = plan.cases.length > 1 ? (c.caseIndex === 0 ? -dualOffset : dualOffset) : 0;
        this.buildOpenPackedPelican1510(
          c.layers,
          safeLayerIdx,
          mats,
          c.lidInsertEnabled,
          c.lidHandlesCount,
          offsetX
        );
      }
      this.applyExplode(this.currentExploded);
      if (reframe) {
        this.setCameraPreset('iso');
      }
      return;
    }

    if (state.line === 'recon') {
      if (state.dualHead && state.handleCount >= 2) {
        // Show XR2 dual inspection setup: split into two ready-to-deploy inspection tools side-by-side!
        const halfA = Math.ceil(state.handleCount / 2);
        const halfB = Math.floor(state.handleCount / 2);
        this.buildPoleAssembly(state, mats, halfA, -0.58, 'recon', true);
        this.buildPoleAssembly(state, mats, Math.max(1, halfB), 0.58, 'recon', false);
      } else {
        this.buildPoleAssembly(state, mats, state.handleCount, 0, 'recon', true);
      }
    } else if (state.line === 'pyro') {
      this.buildPoleAssembly(state, mats, state.handleCount, 0, state.pyroHead, true);
    } else if (state.line === 'signal') {
      this.buildSignalAssembly(state, mats);
    }

    // Render true-scale 3D Pelican 1510 Protector Case(s) beside the kit when toggled ON
    if (state.includeHardCase) {
      const mainBoxForCase = new THREE.Box3().setFromObject(this.assemblyRoot);
      const caseCount = state.includeSecondCase ? 2 : 1;
      const caseZ = Math.min(mainBoxForCase.min.z, -0.35) - 1.28;
      for (let ci = 0; ci < caseCount; ci++) {
        const pelican = this.createPelican1510Case(mats);
        if (state.line === 'signal') {
          pelican.position.set(mainBoxForCase.min.x - 1.55 - ci * 2.45, 0, 0.35);
        } else {
          const offsetX = caseCount > 1 ? (ci === 0 ? -1.24 : 1.24) : 0;
          pelican.position.set(offsetX, 0, caseZ);
        }
        pelican.visible = this.caseShellVisible;
        this.caseShellGroups.push(pelican);
        this.assemblyRoot.add(pelican);
        this.registerExplodable(pelican, new THREE.Vector3(0, 0, -0.35));
      }
    }

    // Render any extra individual add-on items staged cleanly beside the main kit
    this.buildExtraItemsStaging(state, mats);

    // Apply current explode factor immediately so no visual snap
    this.applyExplode(this.currentExploded);

    if (reframe) {
      this.setCameraPreset('iso');
    }
  }

  /**
   * Lays out any extra individual add-on items (and unmounted PYRO spare heads when toggled ON)
   * neatly on a subtle kitting mat beside the main kit
   */
  private buildExtraItemsStaging(
    state: KitState,
    mats: ReturnType<FeritViewer3D['createMaterials']>
  ): void {
    const stagedCounts: Record<ExtraItemId, number> = {
      handle: state.extras.handle || 0,
      clearingHead: state.extras.clearingHead || 0,
      endCap: state.extras.endCap || 0,
      pin: state.extras.pin || 0,
      pyroBrush: state.extras.pyroBrush || 0,
      pyroTamper: state.extras.pyroTamper || 0,
      pyroAlign: state.extras.pyroAlign || 0,
    };

    // When "Include all 4 PYRO working heads" is enabled on PYRO, visibly stage the 3 unmounted working heads on the kitting mat!
    if (state.line === 'pyro' && state.includeSpareHeads) {
      const pyroToExtra: Record<'brush' | 'tamper' | 'mirror' | 'align', ExtraItemId> = {
        brush: 'pyroBrush',
        tamper: 'pyroTamper',
        mirror: 'clearingHead',
        align: 'pyroAlign',
      };
      (['brush', 'tamper', 'mirror', 'align'] as const)
        .filter((h) => h !== state.pyroHead)
        .forEach((h) => {
          stagedCounts[pyroToExtra[h]] += 1;
        });
    }

    const totalExtras = (Object.values(stagedCounts) as number[]).reduce((a, b) => a + b, 0);
    if (totalExtras === 0) return;

    // Measure main kit Z extent so extras always stage cleanly in front (+Z) with zero overlap
    const mainBox = new THREE.Box3().setFromObject(this.assemblyRoot);
    const baseZ = Math.max(mainBox.max.z, 0.35) + 0.82;

    const extrasGroup = new THREE.Group();
    const itemsHolder = new THREE.Group();
    extrasGroup.add(itemsHolder);

    const floorY = 0.018;
    let curZ = baseZ;

    // 1) Stage extra 18" FT-HD195BK handles in neat parallel rows beside the main kit
    const handleQty = stagedCounts.handle;
    if (handleQty > 0) {
      for (let i = 0; i < handleQty; i++) {
        const h = this.createHandleSection(mats);
        // Center the 19.5" handle horizontally on X=0 and seat cleanly on floorY
        const b = new THREE.Box3().setFromObject(h);
        const c = new THREE.Vector3();
        b.getCenter(c);
        h.position.set(-c.x, floorY - b.min.y, curZ);
        itemsHolder.add(h);
        curZ += 0.32;
      }
      curZ += 0.34;
    }

    // 2) Stage all other extra individual items & PYRO spare heads in a centered horizontal row (wrapping if > 6 items)
    const compactOrder: ExtraItemId[] = [
      'clearingHead',
      'endCap',
      'pin',
      'pyroBrush',
      'pyroTamper',
      'pyroAlign',
    ];

    const builtCompact: Array<{ obj: THREE.Object3D; width: number; depth: number }> = [];
    for (const id of compactOrder) {
      const qty = stagedCounts[id];
      for (let q = 0; q < qty; q++) {
        let obj: THREE.Object3D;
        if (id === 'clearingHead') {
          obj = this.createReconMirrorHead(mats, false);
        } else if (id === 'pin') {
          obj = this.createRetainingPin(mats);
          // Lay pin gently angled on the mat so its flat head + wire bail are clearly readable
          obj.rotation.set(Math.PI / 2, 0.35, 0);
          obj.scale.setScalar(1.15);
        } else if (id === 'endCap') {
          obj = this.createEndCap(mats);
          obj.rotation.y = Math.PI / 2;
        } else if (id === 'pyroBrush') {
          obj = this.createPyroBrushHead(mats);
        } else if (id === 'pyroTamper') {
          obj = this.createPyroTamperHead(mats);
        } else {
          // Pair real FERIT Align V2 Large End + Small End cleanly side-by-side with zero overlap
          const alignPair = new THREE.Group();
          const large = this.createPyroAlignHead(mats);
          alignPair.add(large);
          const small = this.createPyroAlignSmallEnd();
          if (small) {
            large.updateMatrixWorld(true);
            small.updateMatrixWorld(true);
            const largeBox = new THREE.Box3().setFromObject(large);
            const smallBox = new THREE.Box3().setFromObject(small);
            small.position.set(largeBox.min.x - 0.18 - smallBox.max.x, 0, 0);
            alignPair.add(small);
          }
          obj = alignPair;
        }

        // Normalize each compact item's local origin to bottom-center (x=0, minY=0, z=0)
        obj.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(obj);
        const c = new THREE.Vector3();
        const sz = new THREE.Vector3();
        b.getCenter(c);
        b.getSize(sz);

        const wrapper = new THREE.Group();
        obj.position.set(-c.x, -b.min.y, -c.z);
        wrapper.add(obj);
        builtCompact.push({
          obj: wrapper,
          width: Math.max(sz.x, 0.24),
          depth: Math.max(sz.z, 0.24),
        });
      }
    }

    if (builtCompact.length > 0) {
      const maxPerRow = 6;
      const gapX = 0.36;
      const gapZ = 0.38;

      for (let start = 0; start < builtCompact.length; start += maxPerRow) {
        const row = builtCompact.slice(start, start + maxPerRow);
        const rowWidth =
          row.reduce((sum, item) => sum + item.width, 0) + gapX * Math.max(0, row.length - 1);
        const rowDepth = Math.max(...row.map((item) => item.depth));

        let cursorX = -rowWidth * 0.5;
        const rowCenterZ = curZ + rowDepth * 0.5;

        for (const item of row) {
          item.obj.position.set(cursorX + item.width * 0.5, floorY, rowCenterZ);
          itemsHolder.add(item.obj);
          cursorX += item.width + gapX;
        }
        curZ += rowDepth + gapZ;
      }
    }

    // 3) Subtle kitting mat under all staged extras with crisp #E4E72B perimeter line
    itemsHolder.updateMatrixWorld(true);
    const stagedBox = new THREE.Box3().setFromObject(itemsHolder);
    if (!stagedBox.isEmpty()) {
      const pad = 0.24;
      const matW = stagedBox.max.x - stagedBox.min.x + pad * 2;
      const matD = stagedBox.max.z - stagedBox.min.z + pad * 2;
      const matCX = (stagedBox.min.x + stagedBox.max.x) * 0.5;
      const matCZ = (stagedBox.min.z + stagedBox.max.z) * 0.5;

      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(matW, 0.012, matD),
        new THREE.MeshStandardMaterial({
          color: 0x131612,
          metalness: 0.15,
          roughness: 0.85,
        })
      );
      tray.position.set(matCX, 0.006, matCZ);
      tray.receiveShadow = true;
      extrasGroup.add(tray);

      const hw = matW * 0.5;
      const hd = matD * 0.5;
      const borderPts = [
        new THREE.Vector3(matCX - hw, 0.014, matCZ - hd),
        new THREE.Vector3(matCX + hw, 0.014, matCZ - hd),
        new THREE.Vector3(matCX + hw, 0.014, matCZ + hd),
        new THREE.Vector3(matCX - hw, 0.014, matCZ + hd),
      ];
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderMat = new THREE.LineBasicMaterial({
        color: 0xe4e72b,
        transparent: true,
        opacity: 0.52,
      });
      const borderLoop = new THREE.LineLoop(borderGeo, borderMat);
      extrasGroup.add(borderLoop);
    }

    this.assemblyRoot.add(extrasGroup);
    // Gently shift the staging mat forward in Exploded view so exploded main parts never collide
    this.registerExplodable(extrasGroup, new THREE.Vector3(0, 0, 0.35));
  }

  public setPackedCaseView(
    enabled: boolean,
    layerIndex = this.activeFoamLayer,
    foamStyle: 'shadow' | 'charcoal' | 'blueprint' = this.foamStyle,
    layoutMode: FoamLayoutMode = this.foamLayoutMode,
    overrides: FoamPlacementOverrides = this.foamOverrides,
    headOrientations: HeadOrientationOverrides = this.headOrientations,
    layerHandHolds: LayerHandHoldConfig = this.layerHandHolds
  ): void {
    this.packedCaseMode = enabled;
    this.activeFoamLayer = layerIndex;
    this.foamStyle = foamStyle;
    this.foamLayoutMode = layoutMode;
    this.foamOverrides = { ...overrides };
    this.headOrientations = { ...headOrientations };
    this.layerHandHolds = { ...layerHandHolds };
  }

  /**
   * Converts a deterministic 2D pocket polygon (from casePacker.ts) into a Three.js Shape/Path
   * with strictly verified winding via signed shoelace area — eliminates all Earcut triangulation glitches!
   */
  private polygonToThreeShape(
    polyInches: Array<[number, number]>,
    innerW: number,
    innerD: number,
    wantClockwise: boolean
  ): THREE.Shape {
    // Map Pelican interior inches (x: 0..19.75, y: 0..11.00) -> 2D Shape coords before rotateX(-PI/2)
    // Shape X = x/10 - innerW/2, Shape Y = innerD/2 - y/10 (so rotateX(-PI/2) maps Shape Y -> -Z!)
    const pts: Array<[number, number]> = polyInches.map(([ix, iy]) => [
      ix / 10 - innerW * 0.5,
      innerD * 0.5 - iy / 10,
    ]);

    // Deduplicate near-identical consecutive points for rock-solid Earcut triangulation
    const clean: Array<[number, number]> = [];
    for (const pt of pts) {
      const prev = clean[clean.length - 1];
      if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.0004) {
        clean.push(pt);
      }
    }
    if (
      clean.length > 2 &&
      Math.hypot(
        clean[0][0] - clean[clean.length - 1][0],
        clean[0][1] - clean[clean.length - 1][1]
      ) < 0.0004
    ) {
      clean.pop();
    }

    // Signed shoelace area (> 0 = CCW, < 0 = CW)
    let area2 = 0;
    for (let i = 0; i < clean.length; i++) {
      const [x1, y1] = clean[i];
      const [x2, y2] = clean[(i + 1) % clean.length];
      area2 += x1 * y2 - x2 * y1;
    }

    const isCurrentlyCW = area2 < 0;
    if (isCurrentlyCW !== wantClockwise) {
      clean.reverse();
    }

    const shape = new THREE.Shape();
    if (clean.length > 0) {
      shape.moveTo(clean[0][0], clean[0][1]);
      for (let i = 1; i < clean.length; i++) {
        shape.lineTo(clean[i][0], clean[i][1]);
      }
      shape.closePath();
    }
    return shape;
  }

  /**
   * Builds a single packed 3D part (or shared pin well / stacked handles) fitted into its custom contoured foam pocket
   */
  private createPackedPartMesh(
    pocket: PackedPocket,
    mats: ReturnType<FeritViewer3D['createMaterials']>
  ): THREE.Object3D {
    let obj: THREE.Object3D;
    if (pocket.type === 'handle') {
      obj = this.createHandleSection(mats);
    } else if (pocket.type === 'clearingHead') {
      // Bake vertical flush orientation directly into cloned Clearing Head geometries:
      // rotZ(-151.16deg) -> rotY(90deg) -> rotZ(-90deg in-plane):
      // Keeps 6" mirror 100% VERTICAL at exact 6.000" total height (down from 7.29"!),
      // machined Clearing Head at UPPER section (3.0"..6.0") & Streamlight flush/below top foam!
      const headGrp = new THREE.Group();
      if (this.realClearingHeadParts) {
        const posture = pocket.posture ?? 'vertical';
        const rotTrayY = -THREE.MathUtils.degToRad(pocket.rotDeg ?? 0);
        for (const part of this.realClearingHeadParts) {
          const geo = part.geometry.clone();
          if (posture === 'mirror-up') {
            // Laying FLAT in 1 single 70 mm layer: stainless mirror sheet flat on TOP (Y=1.38..1.50"), head recessed below
            geo.rotateZ(THREE.MathUtils.degToRad(120));
          } else if (posture === 'mirror-down') {
            // Laying FLAT in 1 single 70 mm layer: stainless mirror sheet flat on BOTTOM (Y=0.13..0.25"), head facing UP
            geo.rotateZ(THREE.MathUtils.degToRad(-60));
          } else {
            // Default VERTICAL flush orientation (6.000" tall spanning both 70 mm trays, hex head at upper section)
            geo.rotateZ(THREE.MathUtils.degToRad(-151.16));
            geo.rotateY(Math.PI / 2);
            geo.rotateZ(-Math.PI / 2);
          }
          if (rotTrayY !== 0) {
            // Exact top-down clockwise/counter-clockwise rotation matching 2D foam cutout!
            geo.rotateY(rotTrayY);
          }
          geo.computeVertexNormals();

          let mat: THREE.Material = mats.body;
          if (part.role === 'mirror') mat = mats.mirror;
          else if (part.role === 'light') mat = mats.streamlight;
          else if (part.role === 'screw') mat = mats.stainless;
          else if (part.role === 'washer') mat = mats.polycarbonate;

          headGrp.add(new THREE.Mesh(geo, mat));
        }
      } else {
        headGrp.add(this.createReconMirrorHead(mats, false));
      }
      obj = headGrp;
    } else if (pocket.type === 'pinWell') {
      // Arrange all McMaster 90978A200 clips cleanly inside the shared accessory well
      const wellGrp = new THREE.Group();
      const count = Math.max(1, pocket.stackCount);
      const cols = Math.min(4, Math.max(2, Math.ceil(count / 2)));
      const rows = Math.ceil(count / cols);
      const spanX = Math.max(0.06, (pocket.w - 1.65) / 10);
      const spanZ = Math.max(0.02, (pocket.d - 1.55) / 10);

      for (let idx = 0; idx < count; idx++) {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const pin = this.createRetainingPin(mats);
        pin.rotation.set(Math.PI / 2, 0, Math.PI / 2);
        const px = cols === 1 ? 0 : -spanX * 0.5 + (c / (cols - 1)) * spanX;
        const pz = rows === 1 ? 0 : -spanZ * 0.5 + (r / (rows - 1)) * spanZ;
        pin.position.set(px, 0, pz);
        wellGrp.add(pin);
      }
      obj = wellGrp;
    } else if (pocket.type === 'endCap') {
      obj = this.createEndCap(mats);
    } else if (pocket.type === 'pyroBrush') {
      obj = this.createPyroBrushHead(mats);
    } else if (pocket.type === 'pyroTamper') {
      obj = this.createPyroTamperHead(mats);
    } else if (pocket.type === 'pyroAlignLarge') {
      obj = this.createPyroAlignLargeBody(mats);
    } else if (pocket.type === 'pyroAlignSmall') {
      obj = this.createPyroAlignSmallBody(mats);
    } else if (pocket.type === 'pyroAlignRing') {
      obj = this.createPyroAlignSingleRing(mats);
    } else if (pocket.type === 'tripodBase') {
      const grp = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.036, 1.75, 16),
          mats.body
        );
        leg.rotation.z = Math.PI / 2;
        leg.position.set(0, i === 1 ? 0.06 : 0, (i - 1) * 0.09);
        grp.add(leg);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20), mats.collar);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = -0.82;
      grp.add(hub);
      obj = grp;
    } else if (pocket.type === 'signalFlood') {
      const grp = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.08), mats.body);
      grp.add(bar);
      for (const sx of [-0.42, 0.42]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.16), mats.darkMetal);
        lamp.position.set(sx, 0, 0.1);
        grp.add(lamp);
      }
      obj = grp;
    } else if (pocket.type === 'signalBeacon') {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.12, 24), mats.darkMetal);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.24, 24), mats.beaconGlassOff);
      dome.position.y = 0.18;
      grp.add(base, dome);
      obj = grp;
    } else {
      const grp = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.36), mats.darkMetal);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.28), mats.collar);
      clamp.position.y = 0.06;
      grp.add(plate, clamp);
      obj = grp;
    }

    // Apply shared 2D/3D orientation contract (rotGrp -> flipGrp -> obj) for all non-clearingHead parts:
    // 1) flipY FIRST (rigid 180deg flip about local X axis -> maps 2D (u, v) to (u, D0 - v), zero negative scale)
    // 2) rotDeg SECOND (top-down CW rotation -> Ry(-degToRad(rotDeg)); legacy rotated:true == rotDeg:270 == Ry(+PI/2))
    let oriented: THREE.Object3D = obj;
    if (pocket.type !== 'clearingHead') {
      if (pocket.flipY) {
        const flipGrp = new THREE.Group();
        flipGrp.add(oriented);
        flipGrp.rotation.x = Math.PI;
        oriented = flipGrp;
      }
      const rotDeg =
        pocket.rotDeg !== undefined
          ? pocket.rotDeg
          : pocket.rotated
            ? 270
            : 0;
      if (rotDeg !== 0) {
        const rotGrp = new THREE.Group();
        rotGrp.add(oriented);
        rotGrp.rotation.y = -THREE.MathUtils.degToRad(rotDeg);
        oriented = rotGrp;
      }
    }

    // Keep true 1:1 CAD scale for real STEP models (handles, Clearing Head, pinWell, Align V2 bodies & rings);
    // only clamp oversized procedural placeholders
    oriented.updateMatrixWorld(true);
    const isReal1to1Cad =
      pocket.type === 'handle' ||
      pocket.type === 'clearingHead' ||
      pocket.type === 'pinWell' ||
      pocket.type === 'pyroAlignLarge' ||
      pocket.type === 'pyroAlignSmall' ||
      pocket.type === 'pyroAlignRing';
    if (!isReal1to1Cad) {
      const box = new THREE.Box3().setFromObject(oriented);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const maxW = (pocket.w - 0.03) / 10;
      const maxD = (pocket.d - 0.03) / 10;
      const scaleX = sz.x > maxW ? maxW / sz.x : 1;
      const scaleZ = sz.z > maxD ? maxD / sz.z : 1;
      const uniformScale = Math.min(1, scaleX, scaleZ);
      if (uniformScale < 0.995) {
        oriented.scale.multiplyScalar(uniformScale);
      }
    }

    oriented.updateMatrixWorld(true);
    const fittedBox = new THREE.Box3().setFromObject(oriented);
    const fittedCenter = new THREE.Vector3();
    fittedBox.getCenter(fittedCenter);

    const wrapper = new THREE.Group();
    oriented.position.sub(new THREE.Vector3(fittedCenter.x, fittedBox.min.y, fittedCenter.z));
    wrapper.add(oriented);
    this.enableShadows(wrapper);
    return wrapper;
  }

  /**
   * Renders an OPEN Pelican 1510 Protector Case with extruded 2-tone CNC shadow foam
   * and every real 3D CAD part nested inside its auto-arranged custom foam pocket.
   * On multi-tray kits (e.g. RECON XR2), exploding reveals BOTH stacked trays simultaneously!
   */
  private buildOpenPackedPelican1510(
    layers: FoamLayerPlan[],
    activeLayerIdx: number,
    mats: ReturnType<FeritViewer3D['createMaterials']>,
    includeLidInsert = false,
    lidHandlesCount = 0,
    offsetX = 0
  ): void {
    const caseRoot = new THREE.Group();
    caseRoot.position.x = offsetX;
    this.assemblyRoot.add(caseRoot);
    const L = PELICAN_1510.exteriorW / 10; // 2.20
    const D = PELICAN_1510.exteriorD / 10; // 1.381
    const innerW = PELICAN_1510.interiorW / 10; // 1.975
    const innerD = PELICAN_1510.interiorD / 10; // 1.10
    const baseH = 0.62;
    const lidH = 0.22;
    const wallX = (L - innerW) * 0.5;
    const wallZ = (D - innerD) * 0.5;

    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x17191b,
      metalness: 0.08,
      roughness: 0.68,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1f2225,
      metalness: 0.1,
      roughness: 0.62,
    });
    const latchMat = new THREE.MeshStandardMaterial({
      color: 0x101213,
      metalness: 0.12,
      roughness: 0.55,
    });

    const caseGroup = new THREE.Group();

    if (this.realPelicanBaseParts && this.realPelicanLidParts) {
      // Use the REAL Pelican_1510_Protector_Case.step CAD shell (hollow base + hinged open lid!)
      const logoMat = new THREE.MeshStandardMaterial({
        color: 0x565c62,
        metalness: 0.22,
        roughness: 0.42,
      });
      const sealMat = new THREE.MeshStandardMaterial({
        color: 0x0b0c0d,
        metalness: 0.02,
        roughness: 0.92,
      });
      const pickMat = (role: 'shell' | 'hardware' | 'logo' | 'seal') =>
        role === 'hardware'
          ? mats.stainless
          : role === 'logo'
            ? logoMat
            : role === 'seal'
              ? sealMat
              : shellMat;

      for (const p of this.realPelicanBaseParts) {
        caseGroup.add(new THREE.Mesh(p.geometry, pickMat(p.role)));
      }

      // Pivot the real Pelican 1510 lid open -100deg around its exact rear hinge pin axis (Y=0.650, Z=-0.6595)!
      const hingeY = 0.65;
      const hingeZ = -0.6595;
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, hingeY, hingeZ);
      lidPivot.rotation.x = -THREE.MathUtils.degToRad(100);

      const lidInner = new THREE.Group();
      lidInner.position.set(0, -hingeY, -hingeZ);
      for (const p of this.realPelicanLidParts) {
        lidInner.add(new THREE.Mesh(p.geometry, pickMat(p.role)));
      }

      if (includeLidInsert && this.realPelicanLidInsertParts) {
        // Real CAD Pelican 1510 Lid Handle Rack Insert (plate + 3 snap-in clip rails + 21 stainless fasteners)
        const lidPlateMat = new THREE.MeshStandardMaterial({
          color: 0x22262a,
          metalness: 0.62,
          roughness: 0.38,
        });
        const clipRailMat = new THREE.MeshStandardMaterial({
          color: 0x383f46,
          metalness: 0.18,
          roughness: 0.48,
        });

        for (const p of this.realPelicanLidInsertParts) {
          const m =
            p.role === 'screw'
              ? mats.stainless
              : p.role === 'rail'
                ? clipRailMat
                : lidPlateMat;
          lidInner.add(new THREE.Mesh(p.geometry, m));
        }

        // Dynamically snap 0..4 real FT-HD195BK handles into the exact 4 CAD retention slots inside the lid!
        // Exact STEP slot centers after rotateX(-PI/2): X=0, Y=0.72244, Z=[0.3780, 0.1969, 0.0157, -0.1654]
        const lidHandleSlotZ = [0.37795, 0.19685, 0.01575, -0.16535];
        const lidHandleSlotY = 0.72244;
        const mountedCount = Math.min(4, Math.max(0, lidHandlesCount));
        for (let i = 0; i < mountedCount; i++) {
          const h = this.createHandleSection(mats);
          // Center the full 19.500" (1.950) handle dead on X = [-0.975 .. +0.975], matching exact STEP X=[-9.75..+9.75"]!
          h.position.set(-HANDLE_OA_LEN * 0.5, lidHandleSlotY, lidHandleSlotZ[i]);
          lidInner.add(h);
        }
      } else {
        // Standard convoluted dark charcoal lid foam pad nestled inside the open real Pelican 1510 lid
        const lidFoamMat = new THREE.MeshStandardMaterial({
          color: 0x1d201d,
          roughness: 0.94,
          metalness: 0.02,
          bumpMap: this.knurlTex,
          bumpScale: 0.025,
        });
        const lidFoam = new THREE.Mesh(
          new THREE.BoxGeometry(innerW - 0.03, 0.13, innerD - 0.03),
          lidFoamMat
        );
        lidFoam.position.set(0, 0.77, 0);
        lidInner.add(lidFoam);
      }

      lidPivot.add(lidInner);
      caseGroup.add(lidPivot);
    } else {
      // Procedural fallback before Pelican-1510.glb finishes loading
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(L, 0.07, D), shellMat);
      bottom.position.y = 0.055;
      caseGroup.add(bottom);

      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(L, baseH, wallZ), shellMat);
      frontWall.position.set(0, baseH * 0.5 + 0.025, (D - wallZ) * 0.5);
      caseGroup.add(frontWall);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(L, baseH, wallZ), shellMat);
      backWall.position.set(0, baseH * 0.5 + 0.025, -(D - wallZ) * 0.5);
      caseGroup.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallX, baseH, innerD), shellMat);
      leftWall.position.set(-(L - wallX) * 0.5, baseH * 0.5 + 0.025, 0);
      caseGroup.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallX, baseH, innerD), shellMat);
      rightWall.position.set((L - wallX) * 0.5, baseH * 0.5 + 0.025, 0);
      caseGroup.add(rightWall);

      for (const lx of [-0.62, 0.62]) {
        const latchLower = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.19, 0.055), latchMat);
        latchLower.position.set(lx, baseH - 0.12, D * 0.5 + 0.03);
        caseGroup.add(latchLower);
      }

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, baseH + 0.025, -D * 0.5);
      lidPivot.rotation.x = -THREE.MathUtils.degToRad(102);
      const lidBack = new THREE.Mesh(new THREE.BoxGeometry(L, 0.05, D), shellMat);
      lidBack.position.set(0, lidH, D * 0.5);
      lidPivot.add(lidBack);
      caseGroup.add(lidPivot);

      for (const ww of PELICAN_1510.wheelWells) {
        const wwMesh = new THREE.Mesh(
          new THREE.BoxGeometry(ww.w / 10, ww.heightIn / 10, ww.d / 10),
          ribMat
        );
        wwMesh.position.set(
          (ww.x + ww.w * 0.5) / 10 - innerW * 0.5,
          0.09 + (ww.heightIn / 10) * 0.5,
          (ww.y + ww.d * 0.5) / 10 - innerD * 0.5
        );
        caseGroup.add(wwMesh);
      }
    }

    // 1/8" PE end bumper strips glued to rigid +/-X Pelican inner walls for 19.50" handles
    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0x2a2e29,
      roughness: 0.9,
      metalness: 0.02,
    });
    for (const sideX of [-1, 1]) {
      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(0.0125, 0.5, innerD - 0.04),
        bumperMat
      );
      bumper.position.set(sideX * (innerW * 0.5 - 0.006), 0.36, 0);
      caseGroup.add(bumper);
    }

    this.enableShadows(caseGroup);
    caseGroup.visible = this.caseShellVisible;
    this.caseShellGroups.push(caseGroup);
    caseRoot.add(caseGroup);

    // 2) Authentic 70 mm (2.76") Shadow Foam Yellow Inserts (SKU SFS-120/60/70Y: 10 mm black PE top skin + 60 mm yellow core)
    //    Supports 1 or 2 stacked 70 mm trays (140 mm / 5.51" total inside 5.79" Pelican 1510 base); both separate on explode!
    const isShadow = this.foamStyle !== 'charcoal';
    const shadowYellowMat = new THREE.MeshStandardMaterial({
      color: isShadow ? 0xf2c814 : 0x151715,
      emissive: isShadow ? 0x3a2e02 : 0x000000,
      emissiveIntensity: isShadow ? 0.35 : 0,
      roughness: 0.78,
      metalness: 0.02,
    });
    const topFoamMat = new THREE.MeshStandardMaterial({
      color: 0x191b1b,
      roughness: 0.92,
      metalness: 0.02,
    });

    const isMultiTray = layers.length > 1;
    const trayThickness = 70 / 254; // 0.2756 scene units = exact 70 mm (2.756") Shadow Foam sheet
    const topSkinDepth = 10 / 254; // 0.0394 scene units = ~10 mm black PE top face
    const yellowCoreDepth = trayThickness - topSkinDepth; // 0.2362 scene units = ~60 mm yellow peelable PE core
    const baseBackingDepth = 0.018; // ~4.5 mm solid bottom skin (punched open on through-cuts)
    const ringPitch = 0.0198; // 0.1875" plate + 0.010" visual seam so stacked rings read crisply
    const ringFanGap = 0.19; // ~1.9" clean vertical air gap between fanned rings at 100% Exploded

    // Dynamically raise Layer 1's exploded height whenever Layer 2 holds a stacked ring column so all fanned rings stay 100% clear of Tray 1's underside!
    const layer2MaxRingStack = isMultiTray
      ? layers
          .filter((l) => l.layerIndex === 1)
          .flatMap((l) => l.pockets)
          .filter((p) => p.type === 'pyroAlignRing' && !p.isPassThrough)
          .reduce((max, p) => Math.max(max, Math.max(1, p.stackCount)), 0)
      : 0;
    const lowerTrayExplodeY = 0.62;
    const lowerRingBaseTopY = 0.074 + trayThickness + lowerTrayExplodeY + 0.16;
    const l2TopRingExplodedY =
      layer2MaxRingStack > 0
        ? lowerRingBaseTopY + (layer2MaxRingStack - 1) * (ringPitch + ringFanGap) + 0.02
        : 0;
    const layer1MaxRingStack = layers
      .filter((l) => l.layerIndex === 0)
      .flatMap((l) => l.pockets)
      .filter((p) => p.type === 'pyroAlignRing' && !p.isPassThrough)
      .reduce((max, p) => Math.max(max, Math.max(1, p.stackCount)), 0);
    const upperTrayExplodeY =
      isMultiTray && layer2MaxRingStack > 0
        ? Math.max(1.32, l2TopRingExplodedY + 0.38 - 0.351)
        : 1.32;
    this.packedExplodeExtraLift = Math.max(
      this.packedExplodeExtraLift,
      isMultiTray ? upperTrayExplodeY - 1.32 : 0,
      layer1MaxRingStack > 2 ? (layer1MaxRingStack - 2) * 0.14 : 0
    );

    for (const layer of layers) {
      const trayUnit = new THREE.Group();
      const isUpper = layer.layerIndex === 0;
      // 2× 70 mm stacked inside Pelican 1510 base: Layer 2 = 0.074..0.350, Layer 1 = 0.351..0.627 (flush w/ 1510 rim!)
      const trayBottomY = isUpper ? 0.351 : 0.074;
      const trayTopY = trayBottomY + trayThickness;

      // Exploded vertical spacing so at 100% explode BOTH chunky 70 mm trays & all parts separate with zero clipping:
      const trayExplodeY = isMultiTray ? (isUpper ? upperTrayExplodeY : lowerTrayExplodeY) : 0.24;
      const partExplodeY = isMultiTray ? (isUpper ? upperTrayExplodeY + 0.42 : 1.06) : 0.88;

      const foamTrayGroup = new THREE.Group();

      // A) Solid yellow bottom skin (matches exact outer perimeter including wheel-well notches & hand holds,
      //    punched open wherever a deep 6" Clearing Head cuts completely through the 70 mm sheet!)
      const backingShape = this.polygonToThreeShape(layer.outerPolygon, innerW, innerD, false);

      for (const p of layer.pockets) {
        const isThroughCut = (isMultiTray && isUpper && p.deepZone) || Boolean(p.isPassThrough);
        if (isThroughCut) {
          backingShape.holes.push(this.polygonToThreeShape(p.polygon, innerW, innerD, true));
        }
      }

      const backingGeo = new THREE.ExtrudeGeometry(backingShape, {
        depth: baseBackingDepth,
        bevelEnabled: false,
      });
      backingGeo.rotateX(-Math.PI / 2);
      const shadowBacking = new THREE.Mesh(backingGeo, shadowYellowMat);
      shadowBacking.position.y = trayBottomY;
      shadowBacking.receiveShadow = true;
      foamTrayGroup.add(shadowBacking);

      // B) 60 mm Yellow Shadow Foam Core + 10 mm Black PE Top Skin, matching exact tray perimeter & sculpted hand holds
      const outerShape = this.polygonToThreeShape(layer.outerPolygon, innerW, innerD, false);

      for (const p of layer.pockets) {
        const hole = this.polygonToThreeShape(p.polygon, innerW, innerD, true);
        outerShape.holes.push(hole);

        // Non-through-cut pockets have a peeled/routed yellow floor at their exact pocketDepth below the black top skin!
        const isThroughCut = (isMultiTray && isUpper && p.deepZone) || Boolean(p.isPassThrough);
        if (!isThroughCut) {
          const floorShape = this.polygonToThreeShape(p.polygon, innerW, innerD, false);
          const floorGeo = new THREE.ShapeGeometry(floorShape);
          floorGeo.rotateX(-Math.PI / 2);
          const peelDepthUnits = Math.min(trayThickness - baseBackingDepth - 0.004, p.pocketDepth / 10);
          const floorY = trayTopY - peelDepthUnits;
          const floorPlate = new THREE.Mesh(floorGeo, shadowYellowMat);
          floorPlate.position.y = floorY;
          floorPlate.receiveShadow = true;
          foamTrayGroup.add(floorPlate);

          // 2-depth stepped Shadow Foam shelf (e.g. Flat Mirror Up: shallow 0.29" mirror support shelf + deeper 1.70" head well)
          if (p.stepShelf) {
            const shelfTopY = trayTopY - p.stepShelf.shelfDepthIn / 10;
            const stepHeight = shelfTopY - floorY;
            if (stepHeight > 0.005) {
              const shelfShape = this.polygonToThreeShape(
                p.stepShelf.shelfPolygon,
                innerW,
                innerD,
                false
              );
              const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, {
                depth: stepHeight,
                bevelEnabled: false,
              });
              shelfGeo.rotateX(-Math.PI / 2);
              const shelfMesh = new THREE.Mesh(shelfGeo, shadowYellowMat);
              shelfMesh.position.y = floorY;
              shelfMesh.castShadow = true;
              shelfMesh.receiveShadow = true;
              foamTrayGroup.add(shelfMesh);
            }
          }

          // Solid full-height center foam island inside hollow pockets (e.g., 6" Align Ring circular foam post!)
          if (p.islandPolygon && p.islandPolygon.length > 2) {
            const islandShape = this.polygonToThreeShape(p.islandPolygon, innerW, innerD, false);
            const coreTopY = trayBottomY + yellowCoreDepth;
            const islandCoreH = coreTopY - floorY;
            if (islandCoreH > 0.002) {
              const islandCoreGeo = new THREE.ExtrudeGeometry(islandShape, {
                depth: islandCoreH,
                bevelEnabled: false,
              });
              islandCoreGeo.rotateX(-Math.PI / 2);
              const islandCoreMesh = new THREE.Mesh(islandCoreGeo, shadowYellowMat);
              islandCoreMesh.position.y = floorY;
              islandCoreMesh.castShadow = true;
              islandCoreMesh.receiveShadow = true;
              foamTrayGroup.add(islandCoreMesh);
            }
            const islandSkinY = Math.max(coreTopY, floorY);
            const islandSkinH = Math.max(0.002, trayTopY - islandSkinY);
            const islandSkinGeo = new THREE.ExtrudeGeometry(islandShape, {
              depth: islandSkinH,
              bevelEnabled: false,
            });
            islandSkinGeo.rotateX(-Math.PI / 2);
            const islandSkinMesh = new THREE.Mesh(islandSkinGeo, topFoamMat);
            islandSkinMesh.position.y = islandSkinY;
            islandSkinMesh.castShadow = false;
            islandSkinMesh.receiveShadow = true;
            foamTrayGroup.add(islandSkinMesh);
          }
        }
      }

      // 60 mm vibrant Yellow PE core walls (visible inside every pocket & along the 70 mm sheet edge when exploded!)
      const coreGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: yellowCoreDepth,
        bevelEnabled: false,
      });
      coreGeo.rotateX(-Math.PI / 2);
      const yellowCoreMesh = new THREE.Mesh(coreGeo, shadowYellowMat);
      yellowCoreMesh.position.y = trayBottomY;
      yellowCoreMesh.castShadow = false;
      yellowCoreMesh.receiveShadow = true;
      foamTrayGroup.add(yellowCoreMesh);

      // 10 mm matte black PE top skin (authentic Shadow Foam top face)
      const skinGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: topSkinDepth,
        bevelEnabled: false,
      });
      skinGeo.rotateX(-Math.PI / 2);
      const topFoamMesh = new THREE.Mesh(skinGeo, topFoamMat);
      topFoamMesh.position.y = trayBottomY + yellowCoreDepth;
      topFoamMesh.castShadow = false;
      topFoamMesh.receiveShadow = true;
      foamTrayGroup.add(topFoamMesh);

      trayUnit.add(foamTrayGroup);
      this.registerExplodable(foamTrayGroup, new THREE.Vector3(0, trayExplodeY, 0));

      // Nest EVERY actual 3D part from this foam layer right onto its peeled/routed yellow pocket floor
      // (Skip pass-through voids on Layer 2 — they receive the lower half of Layer 1's deep vertical Clearing Heads!)
      for (const p of layer.pockets) {
        if (p.isPassThrough) continue;
        const cx = (p.x + p.w * 0.5) / 10 - innerW * 0.5;
        const cz = (p.y + p.d * 0.5) / 10 - innerD * 0.5;
        const peelDepthUnits = Math.min(trayThickness - baseBackingDepth - 0.004, p.pocketDepth / 10);
        const pocketFloorY = trayTopY - peelDepthUnits;

        if (p.type === 'handle' && p.stackCount > 1) {
          // Two 1.25" handles stacked cleanly inside a 2.55" (65 mm) routed pocket in 70 mm Shadow Foam
          const bottomHandle = this.createPackedPartMesh(p, mats);
          bottomHandle.position.set(cx, pocketFloorY + 0.002, cz);
          trayUnit.add(bottomHandle);
          this.registerExplodable(bottomHandle, new THREE.Vector3(0, partExplodeY, 0));

          const topHandle = this.createPackedPartMesh(p, mats);
          topHandle.position.set(cx, pocketFloorY + 0.126, cz);
          trayUnit.add(topHandle);
          this.registerExplodable(topHandle, new THREE.Vector3(0, partExplodeY + 0.24, 0));
          continue;
        }

        if (p.type === 'pyroAlignRing') {
          // Stack all 6" Align Rings vertically over the solid center foam post (0.1875" plate thickness each)
          // At 100% Exploded, start ring #0 cleanly above the foam island top and fan each ring apart by ~2" pitch!
          const ringCount = Math.max(1, p.stackCount);
          const clearanceAboveFoam = isMultiTray && !isUpper ? 0.16 : 0.22;
          const ringBaseExplodeY =
            trayTopY + trayExplodeY + clearanceAboveFoam - (pocketFloorY + 0.002);
          for (let rIdx = 0; rIdx < ringCount; rIdx++) {
            const ringMesh = this.createPackedPartMesh(p, mats);
            ringMesh.position.set(cx, pocketFloorY + 0.002 + rIdx * ringPitch, cz);
            trayUnit.add(ringMesh);
            this.registerExplodable(
              ringMesh,
              new THREE.Vector3(0, ringBaseExplodeY + rIdx * ringFanGap, 0)
            );
          }
          continue;
        }

        const partObj = this.createPackedPartMesh(p, mats);
        let restY = pocketFloorY + 0.005;
        let explodeDeltaY = partExplodeY;
        if (p.type === 'clearingHead' && p.deepZone) {
          // Vertical 6.000" tall Clearing Head rests flush at bottom of Layer 2 foam (Y=0.740", +0.031" clear of real 0.709" Pelican floor!)
          restY = 0.074;
          explodeDeltaY = isMultiTray ? (isUpper ? upperTrayExplodeY + 0.78 : 1.45) : 1.25;
        }
        partObj.position.set(cx, restY, cz);
        trayUnit.add(partObj);
        this.registerExplodable(partObj, new THREE.Vector3(0, explodeDeltaY, 0));
      }

      // Keep bottom layer (Layer 2) always visible even at 0% collapsed; hide Layer 1 only when peeking at Tray 2 at 0%!
      trayUnit.visible = !isMultiTray || layer.layerIndex >= activeLayerIdx;
      caseRoot.add(trayUnit);
      this.multiTrayGroups.push({ layerIndex: layer.layerIndex, group: trayUnit, isMultiTray });
    }

    // Subtle vertical chartreuse corner guide rails when exploding 2 stacked trays
    if (isMultiTray) {
      const lineMat = new THREE.LineDashedMaterial({
        color: 0xe4e72b,
        dashSize: 0.08,
        gapSize: 0.06,
        transparent: true,
        opacity: 0.42,
      });
      const guideTopY = Math.max(2.85, 0.627 + upperTrayExplodeY + 0.85);
      for (const [gx, gz] of [
        [innerW * 0.48, -innerD * 0.46],
        [innerW * 0.48, innerD * 0.46],
        [-innerW * 0.48, 0],
      ]) {
        const lGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(offsetX + gx, 0.35, gz),
          new THREE.Vector3(offsetX + gx, guideTopY, gz),
        ]);
        const l = new THREE.Line(lGeo, lineMat);
        l.computeLineDistances();
        this.helperLinesGroup.add(l);
      }
    }

    this.headFocusPoint.set(0, 0.65, 0);
    this.couplerFocusPoint.set(0, 0.65, 0);
  }

  public setCaseVisible(visible: boolean): void {
    this.caseShellVisible = visible;
    for (const grp of this.caseShellGroups) {
      grp.visible = visible;
    }
  }

  public isCaseVisible(): boolean {
    return this.caseShellVisible;
  }

  public setExploded(value: number): void {
    this.targetExploded = THREE.MathUtils.clamp(value, 0, 1);

    // Automatically pull camera back smoothly when exploding a multi-tray or dual-case Pelican 1510 setup!
    if (
      (this.multiTrayGroups.length > 1 || this.activeCaseCount > 1) &&
      this.packedCaseMode &&
      this.lastState?.includeHardCase
    ) {
      const f = this.targetExploded;
      const extraLift = this.packedExplodeExtraLift;
      const centerY = 0.55 + f * (0.85 + extraLift * 0.5);
      const baseDist = this.activeCaseCount > 1 ? 4.8 : 3.1;
      const dist = baseDist + f * ((this.activeCaseCount > 1 ? 2.85 : 2.55) + extraLift * 1.45);
      this.targetControlsTarget = new THREE.Vector3(0, centerY, -0.1);
      this.targetCameraPos = new THREE.Vector3(
        dist * 0.42,
        centerY + dist * 0.36,
        dist * 0.86
      );
      this.markCameraMoved();
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.markCameraMoved();
    const activeRoot = this.cadRoot.visible ? this.cadRoot : this.assemblyRoot;
    const box = new THREE.Box3().setFromObject(activeRoot);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(this.camera.aspect, 0.5);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

    // Compute perspective-accurate distance so long poles and tall masts both stay comfortably inside HUD margins
    const radius = Math.max(size.length() * 0.5, 0.9);
    const fitH = (size.y * 0.62) / Math.tan(vFov / 2);
    const fitW = (Math.max(size.x, size.z) * 0.62) / Math.tan(hFov / 2);
    const fitDist = Math.max(fitH, fitW, radius * 1.45) * 1.18;

    if (preset === 'iso') {
      const isTall = size.y > size.x * 1.1;
      const yBias = isTall ? size.y * 0.06 : 0;
      this.targetControlsTarget = new THREE.Vector3(center.x, center.y + yBias, center.z);
      this.targetCameraPos = new THREE.Vector3(
        center.x + fitDist * 0.44,
        center.y + yBias + fitDist * (isTall ? 0.24 : 0.38),
        center.z + fitDist * 0.88
      );
    } else if (preset === 'profile') {
      this.targetControlsTarget = center.clone();
      this.targetCameraPos = new THREE.Vector3(center.x, center.y + 0.15, center.z + fitDist * 1.05);
    } else if (preset === 'head') {
      this.targetControlsTarget = this.headFocusPoint.clone();
      const useFrontBlockSide = Boolean(this.realClearingHeadParts) && this.lastState?.line !== 'signal';
      this.targetCameraPos = new THREE.Vector3(
        this.headFocusPoint.x + (useFrontBlockSide ? -0.82 : 1.15),
        this.headFocusPoint.y + (useFrontBlockSide ? 0.52 : 0.65),
        this.headFocusPoint.z + (useFrontBlockSide ? -1.28 : 1.35)
      );
    } else if (preset === 'coupler') {
      this.targetControlsTarget = new THREE.Vector3(
        this.couplerFocusPoint.x,
        this.couplerFocusPoint.y + 0.12,
        this.couplerFocusPoint.z
      );
      this.targetCameraPos = new THREE.Vector3(
        this.couplerFocusPoint.x + 0.85,
        this.couplerFocusPoint.y + 0.62,
        this.couplerFocusPoint.z + 1.32
      );
    } else if (preset === 'top') {
      // Crisp overhead top-down view (tiny +Z offset prevents OrbitControls gimbal lock)
      const isPackedCase = this.packedCaseMode && Boolean(this.lastState?.includeHardCase);
      const targetCenter = isPackedCase ? new THREE.Vector3(0, 0.55, 0) : center.clone();
      const topDist = isPackedCase ? 3.35 : Math.max(fitDist * 1.12, 2.8);
      this.targetControlsTarget = targetCenter;
      this.targetCameraPos = new THREE.Vector3(
        targetCenter.x,
        targetCenter.y + topDist,
        targetCenter.z + 0.04
      );
    }
  }

  private frameObject(root: THREE.Object3D, distanceFactor = 1.45): void {
    this.markCameraMoved();
    const box = new THREE.Box3().setFromObject(root);
    if (box.isEmpty()) return;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 1.2);
    const dist = maxDim * distanceFactor;
    this.targetControlsTarget = center;
    this.targetCameraPos = new THREE.Vector3(
      center.x + dist * 0.55,
      center.y + dist * 0.45,
      center.z + dist * 0.75
    );
  }

  // ==================== CAD IMPORT ====================

  public async loadCadFile(file: File): Promise<ImportedCadInfo> {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const arrayBuffer = await file.arrayBuffer();

    let object: THREE.Object3D;

    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader();
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        loader.parse(arrayBuffer, '', resolve, reject);
      });
      object = gltf.scene;
    } else if (ext === 'stl') {
      const loader = new STLLoader();
      const geometry = loader.parse(arrayBuffer);
      geometry.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xc8cfd6,
        metalness: 0.88,
        roughness: 0.26,
      });
      object = new THREE.Mesh(geometry, mat);
    } else if (ext === 'obj') {
      const loader = new OBJLoader();
      const text = new TextDecoder().decode(arrayBuffer);
      object = loader.parse(text);
    } else {
      throw new Error(`Unsupported format ".${ext}". Please choose a .glb, .gltf, .stl, or .obj file.`);
    }

    return this.mountImportedCad(object, file.name, ext.toUpperCase());
  }

  /**
   * Loads the real converted FERIT FT-HD195BK.glb CAD handle into the standalone CAD Import inspector
   */
  public async loadRealFeritCadPart(): Promise<ImportedCadInfo> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('./models/FT-HD195BK.glb');
    return this.mountImportedCad(gltf.scene, 'FT-HD195BK.glb (from FT-HD195BK.step)', 'REAL CAD GLB');
  }

  /**
   * Generates a realistic sample CNC machined coupler part as fallback
   */
  public loadSampleCadPart(): ImportedCadInfo {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc8cfd6,
      metalness: 0.9,
      roughness: 0.22,
    });

    // Machined flange & quick-lock coupler block (in mm-like proportions)
    const outerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 92, 36), mat);
    outerBarrel.rotation.z = Math.PI / 2;
    group.add(outerBarrel);

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 14, 36), mat);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = 32;
    group.add(flange);

    // 4 machined bolt bosses on flange
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 22, 16), mat);
      boss.rotation.z = Math.PI / 2;
      boss.position.set(34, Math.cos(a) * 26, Math.sin(a) * 26);
      group.add(boss);
    }

    // Cross-pin locking turret
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 56, 20), mat);
    turret.position.set(-14, 0, 0);
    group.add(turret);

    // Front accessory dovetail rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(44, 20, 32), mat);
    rail.position.set(58, 0, 0);
    group.add(rail);

    return this.mountImportedCad(group, 'FERIT-Coupler-Sample.glb', 'SAMPLE GLB');
  }

  private mountImportedCad(
    rawObject: THREE.Object3D,
    fileName: string,
    format: string
  ): ImportedCadInfo {
    // Measure raw bounding box before normalizing
    const rawBox = new THREE.Box3().setFromObject(rawObject);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    // Heuristic unit guess: if max dim < 3, likely meters -> convert to mm; otherwise assume mm
    const scaleToMm = Math.max(rawSize.x, rawSize.y, rawSize.z) < 3 ? 1000 : 1;

    let triangles = 0;
    let meshCount = 0;
    this.importedMaterialsBackup.clear();

    rawObject.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        meshCount++;
        const geo = mesh.geometry;
        if (geo.index) {
          triangles += geo.index.count / 3;
        } else if (geo.attributes.position) {
          triangles += geo.attributes.position.count / 3;
        }
        this.importedMaterialsBackup.set(mesh, mesh.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    // Normalize model to fit nicely (~2.2 scene units) and sit cleanly on y = 0
    const wrapper = new THREE.Group();
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.0001);
    const normScale = 2.1 / maxDim;
    rawObject.scale.setScalar(normScale);

    const scaledBox = new THREE.Box3().setFromObject(rawObject);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    rawObject.position.set(-scaledCenter.x, -scaledBox.min.y + 0.02, -scaledCenter.z);
    wrapper.add(rawObject);

    this.importedRawModel = wrapper;
    this.importedInfo = {
      fileName,
      format,
      sizeMm: {
        x: Math.round(rawSize.x * scaleToMm * 10) / 10,
        y: Math.round(rawSize.y * scaleToMm * 10) / 10,
        z: Math.round(rawSize.z * scaleToMm * 10) / 10,
      },
      triangles: Math.round(triangles),
      meshCount,
    };

    this.rebuildCadStage();
    this.frameObject(this.cadRoot, 1.5);
    return this.importedInfo;
  }

  public setCadOptions(partial: Partial<CadViewOptions>): void {
    this.cadOptions = { ...this.cadOptions, ...partial };
    this.rebuildCadStage();
  }

  public getImportedInfo(): ImportedCadInfo | null {
    return this.importedInfo;
  }

  private rebuildCadStage(): void {
    this.clearGroup(this.cadRoot);
    if (!this.importedRawModel) return;

    // Apply requested material override
    const mode = this.cadOptions.materialMode;
    this.importedRawModel.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mode === 'original') {
          const orig = this.importedMaterialsBackup.get(mesh);
          if (orig) mesh.material = orig;
        } else if (mode === 'aluminum') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0xc9d0d6,
            metalness: 0.92,
            roughness: 0.24,
          });
        } else if (mode === 'black') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0x1e2124,
            metalness: 0.78,
            roughness: 0.34,
          });
        } else if (mode === 'chartreuse') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0xd9de2d,
            metalness: 0.55,
            roughness: 0.3,
          });
        } else if (mode === 'wireframe') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0xe4e72b,
            wireframe: true,
          });
        }
      }
    });

    if (this.cadOptions.attachToHandle) {
      // Mount imported CAD part directly onto a live FERIT 18" modular handle section!
      const finish = this.lastState?.finish ?? 'black';
      const mats = this.createMaterials(finish);
      const handle = this.createHandleSection(mats);
      handle.position.set(-HANDLE_LEN, 0.72, 0);
      this.cadRoot.add(handle);

      const pin = this.createRetainingPin(mats);
      pin.position.set(-0.06, 0.72, 0);
      this.cadRoot.add(pin);

      // Position imported model docked at x = 0.35, y = 0.72
      const docked = new THREE.Group();
      docked.add(this.importedRawModel);
      const b = new THREE.Box3().setFromObject(this.importedRawModel);
      const sz = new THREE.Vector3();
      b.getSize(sz);
      docked.position.set(sz.x * 0.42, 0.72 - sz.y * 0.5, 0);
      this.cadRoot.add(docked);
    } else {
      this.importedRawModel.position.set(0, 0, 0);
      this.cadRoot.add(this.importedRawModel);
    }
  }

  private applyExplode(factor: number): void {
    for (const part of this.explodables) {
      part.obj.position
        .copy(part.basePos)
        .addScaledVector(part.explodeOffset, factor);
    }

    // Keep bottom layer (Layer 2) always visible even at 0% explode; hide Layer 1 only when peeking at Tray 2 at 0%!
    if (this.multiTrayGroups.length > 1) {
      const showAllTrays = factor >= 0.04;
      for (const t of this.multiTrayGroups) {
        t.group.visible = !t.isMultiTray || showAllTrays || t.layerIndex >= this.activeFoamLayer;
      }
    }

    this.helperLinesGroup.visible = !this.cadRoot.visible && factor > 0.04;
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    // Smooth exploded view interpolation
    if (Math.abs(this.currentExploded - this.targetExploded) > 0.0005) {
      const rate = this.reducedMotion ? 1 : Math.min(1, dt * 8.5);
      this.currentExploded = THREE.MathUtils.lerp(
        this.currentExploded,
        this.targetExploded,
        rate
      );
      this.applyExplode(this.currentExploded);
    }

    // Smooth camera preset transition
    if (this.targetCameraPos && this.targetControlsTarget) {
      this.lastCameraInteractionMs = performance.now();
      this.controls.autoRotate = false;
      const rate = this.reducedMotion ? 1 : Math.min(1, dt * 6.5);
      this.camera.position.lerp(this.targetCameraPos, rate);
      this.controls.target.lerp(this.targetControlsTarget, rate);
      if (
        this.camera.position.distanceTo(this.targetCameraPos) < 0.015 &&
        this.controls.target.distanceTo(this.targetControlsTarget) < 0.015
      ) {
        this.targetCameraPos = null;
        this.targetControlsTarget = null;
      }
    } else {
      // Start smooth 360deg idle showroom orbit after 5 seconds of no camera movement
      const isCadTurntableActive = this.cadRoot.visible && this.cadOptions.autoRotate;
      const shouldIdleRotate =
        !this.reducedMotion &&
        !this.userInteracting &&
        !isCadTurntableActive &&
        performance.now() - this.lastCameraInteractionMs >= FeritViewer3D.IDLE_ROTATE_DELAY_MS;
      this.controls.autoRotate = shouldIdleRotate;
      if (shouldIdleRotate) {
        this.controls.autoRotateSpeed = FeritViewer3D.IDLE_ROTATE_SPEED;
      }
    }

    // Beacon subtle rotor spin when light is on
    if (!this.reducedMotion && this.lastState?.lightOn) {
      for (const r of this.beaconRotors) {
        r.rotation.y += dt * 4.2;
      }
    }

    // CAD turntable rotation if enabled
    if (this.cadRoot.visible && this.cadOptions.autoRotate && !this.reducedMotion) {
      this.cadRoot.rotation.y += dt * 0.45;
    } else if (this.cadRoot.rotation.y !== 0 && !this.cadOptions.autoRotate) {
      this.cadRoot.rotation.y = 0;
    }

    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    const canvasEl = this.renderer.domElement;
    canvasEl.removeEventListener('pointerdown', this.onCanvasInteract);
    canvasEl.removeEventListener('wheel', this.onCanvasInteract);
    canvasEl.removeEventListener('touchstart', this.onCanvasInteract);
    canvasEl.removeEventListener('dblclick', this.onCanvasInteract);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.knurlTex.dispose();
  }
}
